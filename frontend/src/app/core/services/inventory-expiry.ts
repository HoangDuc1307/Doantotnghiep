export type ExpiryFilter = 'all' | 'soon' | 'expired';

export function expiryDays(value: string | null, today = new Date()): number | null {
  const match = value && /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(value);
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  const expiry = new Date(0);
  expiry.setUTCFullYear(year, month - 1, day);
  if (expiry.getUTCFullYear() !== year || expiry.getUTCMonth() !== month - 1 || expiry.getUTCDate() !== day) return null;
  return (expiry.getTime() - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000;
}
