const { test } = require('node:test');
const assert = require('node:assert/strict');
const admin = require('firebase-admin');
const { randomUUID } = require('node:crypto');
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.GCLOUD_PROJECT?.startsWith('demo-')) throw Error('Demo emulator required');
process.env.VISIT_STATS_EXCLUDED_UIDS = 'test-excluded';
process.env.VISIT_STATS_COLLECTION_START = '2026-12-01T00:00:00+09:00';
admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT });
const { recordVisit, readVisitStats, recordServiceView, getVisitStatistics } = require('../lib/visitStats');
const { deleteVisitStatsForAccount, VISIT_RECEIPTS, VISIT_LIMITS, VISIT_DAILY_ACCOUNTS } = require('../lib/visitStatsRetention');
const { INTERNAL_ADMIN_UID: ADMIN } = require('../lib/internalEntitlements');
const { koreaDay, pseudonym } = require('../lib/visitStatsCore');
let listCalls = [];
let authUnavailable = false;
admin.auth().listUsers = async (size, token) => {
  listCalls.push({size,token});
  if (authUnavailable) throw Error("synthetic Auth outage");
  return token ? {users:[{uid:'admin'}]} : {users:[{uid:'one'},{uid:'two'}],pageToken:'next'};
};
const db = admin.firestore();
const ref = db.doc('privateVisitStats/v1');
const now = new Date('2026-12-03T03:00:00Z');
async function reset() {
  await db.recursiveDelete(ref);
  for (const uid of ['a', 'b', 'retiring', 'other']) await db.doc(`users/${uid}`).set({ accountStatus: 'active' });
}

test('account deduplication, receipts, KST boundaries, exclusions, authorization and privacy', async () => {
  await reset();
  await assert.rejects(readVisitStats(), { code: 'unauthenticated' });
  await assert.rejects(readVisitStats('ordinary'), { code: 'permission-denied' });
  await assert.rejects(recordVisit('', randomUUID()), { code: 'unauthenticated' });
  await assert.rejects(recordVisit('a', '../invalid'), { code: 'invalid-argument' });
  assert.equal(koreaDay(new Date('2026-12-02T14:59:59Z')), '2026-12-02');
  assert.equal(koreaDay(new Date('2026-12-02T15:00:00Z')), '2026-12-03');
  const receipt = randomUUID();
  await Promise.all([recordVisit('a', receipt, now), recordVisit('a', receipt, now), recordVisit('a', randomUUID(), now)]);
  await recordVisit('b', randomUUID(), now);
  await recordVisit(ADMIN, randomUUID(), now);
  await recordVisit('test-excluded', randomUUID(), now);
  let s = await readVisitStats(ADMIN, now);
  assert.deepEqual(s.total, { accounts: 2, views: 3 });
  assert.equal(s.today.accounts, 2);
  assert.equal(s.days.length, 30);
  assert.equal(s.registeredAccounts,3);
  assert.deepEqual(listCalls.slice(-2),[{size:1000,token:undefined},{size:1000,token:'next'}]);
  assert.equal(s.calendarMonth,'2026-12');
  assert.equal(s.calendarDays.length,31);
  assert.deepEqual(s.calendarDays[2],{date:'2026-12-03',accounts:2,views:3});
  const november = await readVisitStats(ADMIN,now,'2026-11');
  assert.equal(november.calendarDays.length,30);
  assert(november.calendarDays.every(row=>row.accounts===0 && row.views===0));
  assert.equal((await readVisitStats(ADMIN,now,'2024-02')).calendarDays.length,29);
  for(const month of ['2026-13','2027-01','../bad',123,null]) await assert.rejects(readVisitStats(ADMIN,now,month),{code:'invalid-argument'});
  assert.equal((await readVisitStats(ADMIN,new Date('2026-12-31T15:00:00Z'),'2027-01')).calendarDays.length,31);
  authUnavailable = true;
  const degraded = await readVisitStats(ADMIN,now);
  assert.equal(degraded.registeredAccounts,null);
  assert.deepEqual(degraded.total,s.total);
  authUnavailable = false;
  const callsBefore = listCalls.length;
  await assert.rejects(readVisitStats('ordinary',now,'2026-12'),{code:'permission-denied'});
  assert.equal(listCalls.length,callsBefore);
  const direct = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${process.env.GCLOUD_PROJECT}/databases/(default)/documents/privateVisitStats/v1`);
  assert.equal(direct.status,403,'client direct statistics access must be denied by existing Rules');
  const next = new Date('2026-12-03T15:00:00Z');
  await recordVisit('a', receipt, next);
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
  const accounts = await ref.collection('accounts').get();
  assert.equal(accounts.size, 2);
  for (const d of accounts.docs) { assert.match(d.id, /^[a-f0-9]{64}$/); assert.deepEqual(Object.keys(d.data()), ['lastDay']); }
  assert.notEqual(pseudonym('a', 'salt1'), pseudonym('a', 'salt2'));
  for (const collection of [VISIT_RECEIPTS, VISIT_LIMITS, VISIT_DAILY_ACCOUNTS]) {
    const docs = await ref.collection(collection).get();
    assert(docs.size > 0);
    for (const d of docs.docs) {
      assert(d.data().expireAt instanceof admin.firestore.Timestamp);
      assert.match(d.data().account, /^[a-f0-9]{64}$/);
      assert(!('uid' in d.data()) && !('email' in d.data()) && !('ip' in d.data()));
      if (collection === VISIT_DAILY_ACCOUNTS) assert.deepEqual(Object.keys(d.data()).sort(), ['account', 'expireAt']);
    }
  }
  assert(!JSON.stringify(await readVisitStats(ADMIN, later)).includes('salt'));
  const hash = pseudonym('a', (await ref.get()).data().salt);
  await ref.collection(VISIT_LIMITS).doc(hash).set({ account: hash, windowStart: Math.floor(later.getTime() / 60000), windowViews: 30 });
  await assert.rejects(recordVisit('a', randomUUID(), later), { code: 'resource-exhausted' });
  await recordVisit('a', randomUUID(), new Date(later.getTime() + 60000));
  await assert.rejects(recordVisit('a', randomUUID(), later, 73 * 3600000), { code: 'invalid-argument' });
  for (const provider of ['password', 'anonymous']) {
    assert.deepEqual(await recordServiceView.run({ data: {viewId: randomUUID(), ageMs: 0}, auth: {uid: 'unverified', token: {firebase: {sign_in_provider: provider}, email_verified: false}} }), {excluded:true});
  }
  await assert.rejects(getVisitStatistics.run({ data: { uid: ADMIN }, auth: { uid: 'ordinary' } }), { code: 'permission-denied' });
  await assert.rejects(recordServiceView.run({ data: { uid: 'spoof', viewId: randomUUID() } }), { code: 'unauthenticated' });
});

test('advance notice gate rejects collection before the effective date, then permits a real owner', async () => {
  await reset();
  const start = new Date('2026-11-30T15:00:00Z');
  assert.deepEqual(await recordVisit('a', randomUUID(), new Date(start.getTime() - 1)), {scheduled:true});
  assert.equal((await ref.get()).exists, false);
  assert.equal((await readVisitStats(ADMIN, start)).collectionStartsAt, start.toISOString());
  assert.deepEqual(await recordVisit('a', randomUUID(), start), {recorded:true});
  assert.deepEqual(await recordVisit('nonexistent', randomUUID(), now), {excluded:true});
});

test('claimed final deletion erases only owner pseudonyms, is retryable, preserves numerical aggregates', async () => {
  await reset();
  await recordVisit('retiring', randomUUID(), now);
  await recordVisit('other', randomUUID(), now);
  const salt = (await ref.get()).data().salt;
  const retiredHash = pseudonym('retiring', salt);
  await assert.rejects(deleteVisitStatsForAccount('retiring'), /claimed account deletion/);
  const owner = db.doc('users/retiring');
  await owner.set({ accountStatus:'pending_deletion', deletionStartedAt:admin.firestore.Timestamp.fromDate(now) });
  assert.deepEqual(await recordVisit('retiring', randomUUID(), now), {excluded:true});
  // Add >1 batch of receipts to verify bounded repeated cleanup and other-owner isolation.
  let batch = db.batch();
  for (let i=0;i<270;i++) batch.set(ref.collection(VISIT_RECEIPTS).doc(`retiring-${i}`), {account:retiredHash});
  await batch.commit();
  await deleteVisitStatsForAccount('retiring');
  await deleteVisitStatsForAccount('retiring');
  assert.equal((await ref.collection('accounts').doc(retiredHash).get()).exists, false);
  assert.equal((await ref.collection(VISIT_LIMITS).doc(retiredHash).get()).exists, false);
  for (const collection of [VISIT_RECEIPTS, VISIT_DAILY_ACCOUNTS]) {
    assert.equal((await ref.collection(collection).where('account','==',retiredHash).get()).size,0);
    assert((await ref.collection(collection).where('account','==',pseudonym('other',salt)).get()).size > 0);
  }
  const afterGrace = new Date(now.getTime()+31*86400000);
  const stats = await readVisitStats(ADMIN, afterGrace);
  assert.deepEqual(stats.total,{accounts:2,views:2});
  assert.deepEqual(stats.week,{accounts:0,views:0});
  await owner.delete();
  assert.deepEqual(await recordVisit('retiring',randomUUID(),afterGrace),{excluded:true});
});
