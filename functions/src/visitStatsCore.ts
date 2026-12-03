import { createHmac } from 'crypto';

export function koreaDay(now: Date): string {
  return new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}
export function recentDays(now: Date, length: number): string[] {
  return Array.from({ length }, (_, i) => koreaDay(new Date(now.getTime() - (length - 1 - i) * 86400_000)));
}
export function pseudonym(uid: string, salt: string): string {
  return createHmac('sha256', salt).update(uid).digest('hex');
}
export function validViewId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9-]{36}$/i.test(value);
}
