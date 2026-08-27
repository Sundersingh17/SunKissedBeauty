export function parseTimeLabel(label: string): { hour: number; minute: number } | null {
  const match = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const isPM = match[3].toUpperCase() === 'PM';
  if (hour === 12) hour = isPM ? 12 : 0;
  else if (isPM) hour += 12;
  return { hour, minute };
}

/** Combines a date-only value with a "10:30 AM"-style label into a real Date. */
export function combineDateAndTime(date: Date | string, timeLabel: string): Date | null {
  const time = parseTimeLabel(timeLabel);
  if (!time) return null;
  const dt = new Date(date);
  if (Number.isNaN(dt.getTime())) return null;
  dt.setHours(time.hour, time.minute, 0, 0);
  return dt;
}

/** True if the given date+time slot is already in the past relative to right now. */
export function isSlotInPast(date: Date | string, timeLabel: string, now: Date = new Date()): boolean {
  const dt = combineDateAndTime(date, timeLabel);
  if (!dt) return false; // unparseable time label — let other validation catch it
  return dt.getTime() <= now.getTime();
}
