import * as admin from 'firebase-admin';

export const VISIT_STATS_ROOT = 'privateVisitStats/v1';
// Dedicated names keep TTL policies scoped to this feature, rather than generic events/limits.
export const VISIT_RECEIPTS = 'visitViewReceipts';
export const VISIT_LIMITS = 'visitRateLimits';
export const VISIT_DAILY_ACCOUNTS = 'visitDailyAccounts';

/** Called only by the existing, claimed final-deletion worker. Numerical aggregates remain. */
export async function deleteVisitStatsForAccount(uid: string, db = admin.firestore()): Promise<void> {
  const owner = await db.doc(`users/${uid}`).get();
  if (owner.data()?.accountStatus !== 'pending_deletion' || !owner.data()?.deletionStartedAt) {
    throw new Error('Visit cleanup requires a claimed account deletion');
  }
  const ref = db.doc(VISIT_STATS_ROOT);
  const summary = await ref.get();
  const salt = summary.data()?.salt;
  if (!salt) return; // The feature has never collected a visit.
  const { pseudonym } = await import('./visitStatsCore');
  const account = pseudonym(uid, salt);
  // A pending-deletion owner cannot create visits; each bounded batch can safely be retried.
  for (const collection of [VISIT_RECEIPTS, VISIT_DAILY_ACCOUNTS]) {
    for (;;) {
      const docs = await ref.collection(collection).where('account', '==', account).limit(250).get();
      if (docs.empty) break;
      const batch = db.batch();
      for (const doc of docs.docs) batch.delete(doc.ref);
      await batch.commit();
    }
  }
  const batch = db.batch();
  batch.delete(ref.collection('accounts').doc(account));
  batch.delete(ref.collection(VISIT_LIMITS).doc(account));
  await batch.commit();
}
