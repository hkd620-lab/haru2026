import * as admin from 'firebase-admin';
import { randomBytes } from 'crypto';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineString } from 'firebase-functions/params';
import { INTERNAL_ADMIN_UID } from './internalEntitlements';
import { VISIT_STATS_ROOT, VISIT_RECEIPTS, VISIT_LIMITS, VISIT_DAILY_ACCOUNTS } from './visitStatsRetention';
import { koreaDay, recentDays, pseudonym, validViewId } from './visitStatsCore';

// Deployment configuration only. Never accept exclusions or identity from request.data.
const excludedUids = defineString('VISIT_STATS_EXCLUDED_UIDS', { default: '', description: '방문 통계 제외 테스트 UID 목록(쉼표 구분)' });
const collectionStart = defineString('VISIT_STATS_COLLECTION_START', { default: '2026-12-11T00:00:00+09:00', description: '개인정보 안내 사전고지 후 집계 시작 시각' });
export function visitCollectionStartsAt(): string {
  const value = collectionStart.value();
  if (!Number.isFinite(Date.parse(value))) throw new HttpsError('failed-precondition', '집계 시작 설정을 확인해 주세요.');
  return new Date(value).toISOString();
}
const options = { region: 'asia-northeast3', maxInstances: 10 };
const root = () => admin.firestore().doc(VISIT_STATS_ROOT);

export async function recordVisit(uid: string, viewId: unknown, now = new Date(), ageMs = 0) {
  if (!uid) throw new HttpsError('unauthenticated', '로그인이 필요합니다.');
  if (!validViewId(viewId)) throw new HttpsError('invalid-argument', '잘못된 화면 식별자입니다.');
  if (!Number.isSafeInteger(ageMs) || ageMs < 0 || ageMs > 72 * 3600_000) throw new HttpsError('invalid-argument', '화면 기록의 유효기간이 지났습니다.');
  if (uid === INTERNAL_ADMIN_UID || excludedUids.value().split(',').map(s => s.trim()).includes(uid)) return { excluded: true };
  if (now.getTime() < Date.parse(visitCollectionStartsAt())) return { scheduled: true };
  const ref = root();
  return admin.firestore().runTransaction(async tx => {
    const owner = await tx.get(admin.firestore().doc(`users/${uid}`));
    if (!owner.exists || owner.data()?.accountStatus === 'pending_deletion' || owner.data()?.deletionStartedAt) return { excluded: true };
    const summary = await tx.get(ref);
    const data = summary.data();
    const salt = data?.salt ?? randomBytes(32).toString('hex');
    const account = pseudonym(uid, salt);
    const day = koreaDay(now);
    const eventRef = ref.collection(VISIT_RECEIPTS).doc(pseudonym(`${account}:${viewId}`, salt));
    const memberRef = ref.collection('accounts').doc(account);
    const dailyRef = ref.collection('days').doc(day);
    const dailyMemberRef = ref.collection(VISIT_DAILY_ACCOUNTS).doc(`${day}_${account}`);
    const limitRef = ref.collection(VISIT_LIMITS).doc(account);
    const [event, member, daily, dailyMember, limit] = await Promise.all([
      tx.get(eventRef), tx.get(memberRef), tx.get(dailyRef), tx.get(dailyMemberRef), tx.get(limitRef),
    ]);
    if (event.exists) return { duplicate: true };
    const windowStart = Math.floor(now.getTime() / 60_000);
    const previous = limit.data();
    const windowViews = previous?.windowStart === windowStart ? previous.windowViews ?? 0 : 0;
    if (windowViews >= 30) throw new HttpsError('resource-exhausted', '잠시 후 다시 기록해 주세요.');
    tx.set(ref, {
      salt, startedAt: data?.startedAt ?? now.toISOString(),
      accounts: (data?.accounts ?? 0) + (member.exists ? 0 : 1),
      views: (data?.views ?? 0) + 1,
    });
    tx.set(memberRef, { lastDay: day });
    tx.set(dailyRef, {
      accounts: (daily.data()?.accounts ?? 0) + (dailyMember.exists ? 0 : 1),
      views: (daily.data()?.views ?? 0) + 1,
    });
    if (!dailyMember.exists) tx.create(dailyMemberRef, { account, expireAt: admin.firestore.Timestamp.fromMillis(now.getTime() + 3 * 86400_000) });
    tx.set(limitRef, { account, windowStart, windowViews: windowViews + 1, expireAt: admin.firestore.Timestamp.fromMillis(now.getTime() + 2 * 86400_000) });
    // Keep minimal receipts to deduplicate even a delayed retry across midnight.
    tx.create(eventRef, { account, expireAt: admin.firestore.Timestamp.fromMillis(now.getTime() + 4 * 86400_000) });
    return { recorded: true };
  });
}

export async function readVisitStats(uid: string | undefined, now = new Date()) {
  if (!uid) throw new HttpsError('unauthenticated', '로그인이 필요합니다.');
  if (uid !== INTERNAL_ADMIN_UID) throw new HttpsError('permission-denied', '관리자만 확인할 수 있습니다.');
  const ref = root();
  const days = recentDays(now, 30);
  // A single read-only transaction gives summary, unique accounts and daily rows one snapshot.
  return admin.firestore().runTransaction(async tx => {
    const summary = await tx.get(ref);
    const daily = await tx.get(ref.collection('days').where(admin.firestore.FieldPath.documentId(), '>=', days[0]).where(admin.firestore.FieldPath.documentId(), '<=', days[29]));
    const weekly = await tx.get(ref.collection('accounts').where('lastDay', '>=', days[23]).count());
    const rows = days.map(date => {
      const d = daily.docs.find(item => item.id === date)?.data();
      return { date, accounts: d?.accounts ?? 0, views: d?.views ?? 0 };
    });
    return {
      today: rows[29],
      week: { accounts: weekly.data().count, views: rows.slice(-7).reduce((sum, row) => sum + row.views, 0) },
      total: { accounts: summary.data()?.accounts ?? 0, views: summary.data()?.views ?? 0 },
      days: rows, collectionStartsAt: visitCollectionStartsAt(), startedAt: summary.data()?.startedAt ?? null, checkedAt: now.toISOString(),
    };
  }, { readOnly: true });
}

export const recordServiceView = onCall(options, request => {
  if (!request.auth) throw new HttpsError('unauthenticated', '로그인이 필요합니다.');
  const token = request.auth.token;
  if (token.firebase?.sign_in_provider === 'anonymous' ||
      (token.firebase?.sign_in_provider === 'password' && token.email_verified !== true)) return { excluded: true };
  if (typeof request.data?.ageMs !== 'number') throw new HttpsError('invalid-argument', '화면 시각이 필요합니다.');
  return recordVisit(request.auth.uid, request.data?.viewId, new Date(), request.data.ageMs);
});
export const getVisitStatistics = onCall(options, request => readVisitStats(request.auth?.uid));
