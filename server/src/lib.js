export const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
export function monthRange(month) {
  const [y, m] = month.split('-').map(Number);
  return { gte: new Date(Date.UTC(y, m - 1, 1)), lt: new Date(Date.UTC(y, m, 1)) };
}
export function streak(dates, now) {
  const set = new Set(dates);
  const d = new Date(now);
  const key = () => d.toISOString().slice(0, 10);
  if (!set.has(key())) d.setUTCDate(d.getUTCDate() - 1);
  let n = 0;
  for (; set.has(key()); d.setUTCDate(d.getUTCDate() - 1)) n++;
  return n;
}
