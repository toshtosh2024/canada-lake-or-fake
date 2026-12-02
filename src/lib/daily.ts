export function jstDate(now = new Date()): string {
  return new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

export function dailyNumber(date = jstDate()): number {
  return 1 + (Date.parse(date) - Date.UTC(2026, 11, 3)) / 86400_000;
}

export function dailySeed(date = jstDate()): string {
  return 'daily-' + date;
}
