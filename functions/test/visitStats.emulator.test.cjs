const { test } = require('node:test');
const assert = require('node:assert/strict');
const admin = require('firebase-admin');
const { randomUUID } = require('node:crypto');
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.GCLOUD_PROJECT?.startsWith('demo-')) throw Error('Demo emulator required');
process.env.VISIT_STATS_EXCLUDED_UIDS = 'test-excluded';
admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT });
const { recordVisit, readVisitStats, recordServiceView, getVisitStatistics } = require('../lib/visitStats');
const { INTERNAL_ADMIN_UID: ADMIN } = require('../lib/internalEntitlements');
const { koreaDay, pseudonym } = require('../lib/visitStatsCore');
const now = new Date('2026-12-03T03:00:00Z');
test('account deduplication, receipts, KST boundaries, exclusions, authorization and privacy', async () => {
  await admin.firestore().recursiveDelete(admin.firestore().doc('privateVisitStats/v1'));
  await assert.rejects(readVisitStats(), { code: 'unauthenticated' });
  await assert.rejects(readVisitStats('ordinary'), { code: 'permission-denied' });
  await assert.rejects(recordVisit('', randomUUID()), { code: 'unauthenticated' });
  await assert.rejects(recordVisit('a', '../invalid'), { code: 'invalid-argument' });
  assert.equal(koreaDay(new Date('2026-12-02T14:59:59Z')), '2026-12-02');
  assert.equal(koreaDay(new Date('2026-12-02T15:00:00Z')), '2026-12-03');
  const receipt = randomUUID();
  // Two concurrent duplicate requests plus a different device, same account.
  await Promise.all([recordVisit('a', receipt, now), recordVisit('a', receipt, now), recordVisit('a', randomUUID(), now)]);
  await recordVisit('b', randomUUID(), now);
  await recordVisit(ADMIN, randomUUID(), now);
  await recordVisit('test-excluded', randomUUID(), now);
  let s = await readVisitStats(ADMIN, now);
  assert.deepEqual(s.total, { accounts: 2, views: 3 });
  assert.equal(s.today.accounts, 2);
  assert.equal(s.days.length, 30);
  const next = new Date('2026-12-03T15:00:00Z');
  await recordVisit('a', receipt, next); // delayed duplicate must not create tomorrow's view
  await recordVisit('a', randomUUID(), next);
  s = await readVisitStats(ADMIN, next);
  assert.equal(s.today.accounts, 1);
  assert.equal(s.today.views, 1);
  assert.deepEqual(s.week, { accounts: 2, views: 4 });
  assert.deepEqual(s.total, { accounts: 2, views: 4 });
  const later = new Date('2026-12-10T15:00:00Z');
  await recordVisit('b', randomUUID(), later);
  s = await readVisitStats(ADMIN, later);
  assert.deepEqual(s.week, { accounts: 1, views: 1 });
  assert.deepEqual(s.total, { accounts: 2, views: 5 });
  const db = admin.firestore();
  const accounts = await db.collection('privateVisitStats/v1/accounts').get();
  assert.equal(accounts.size, 2);
  for (const d of accounts.docs) { assert.match(d.id, /^[a-f0-9]{64}$/); assert.deepEqual(Object.keys(d.data()), ['lastDay']); }
  assert.notEqual(pseudonym('a', 'salt1'), pseudonym('a', 'salt2'));
  const dailyAccounts = await db.collection('privateVisitStats/v1/days/2026-12-03/accounts').get();
  for (const d of dailyAccounts.docs) assert.deepEqual(d.data(), {visited:true});
  for (const collection of ['events','limits']) {
    const docs = await db.collection(`privateVisitStats/v1/${collection}`).get();
    assert(docs.size > 0);
    for (const d of docs.docs) assert(d.data().expireAt instanceof admin.firestore.Timestamp);
  }
  const serialized = JSON.stringify(await readVisitStats(ADMIN, later));
  assert(!serialized.includes('salt'));
  const accountA = admin.firestore().doc(`privateVisitStats/v1/accounts/${pseudonym('a', (await admin.firestore().doc('privateVisitStats/v1').get()).data().salt)}`);
  const dayA = admin.firestore().doc(`privateVisitStats/v1/limits/${accountA.id}`);
  await dayA.set({ windowStart: Math.floor(later.getTime() / 60000), windowViews: 30 });
  await assert.rejects(recordVisit('a', randomUUID(), later), { code: 'resource-exhausted' });
  await recordVisit('a', randomUUID(), new Date(later.getTime() + 60000));
  await assert.rejects(recordVisit('a', randomUUID(), later, 73 * 3600000), { code: 'invalid-argument' });
  assert.deepEqual(await recordServiceView.run({ data: {viewId: randomUUID(), ageMs: 0}, auth: {uid: 'unverified', token: {firebase: {sign_in_provider: 'password'}, email_verified: false}} }), {excluded:true});
  assert.deepEqual(await recordServiceView.run({ data: {viewId: randomUUID(), ageMs: 0}, auth: {uid: 'anonymous', token: {firebase: {sign_in_provider: 'anonymous'}}} }), {excluded:true});
  // Callable wrappers must ignore a spoofed client UID.
  await assert.rejects(getVisitStatistics.run({ data: { uid: ADMIN }, auth: { uid: 'ordinary' } }), { code: 'permission-denied' });
  await assert.rejects(recordServiceView.run({ data: { uid: 'spoof', viewId: randomUUID() } }), { code: 'unauthenticated' });
});
