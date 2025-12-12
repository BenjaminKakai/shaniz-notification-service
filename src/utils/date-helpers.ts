export function isInQuietHours(
  currentTime: Date,
  quietHoursStart: string,
  quietHoursEnd: string,
  timezone: string = 'UTC'
): boolean {
  const timeString = currentTime.toLocaleTimeString('en-US', {
    hour12: false,
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
  });

  const timeParts = timeString.split(':').map(Number);
  const startParts = quietHoursStart.split(':').map(Number);
  const endParts = quietHoursEnd.split(':').map(Number);

  const currentHour = timeParts[0] ?? 0;
  const currentMinute = timeParts[1] ?? 0;
  const startHour = startParts[0] ?? 0;
  const startMinute = startParts[1] ?? 0;
  const endHour = endParts[0] ?? 0;
  const endMinute = endParts[1] ?? 0;

  const currentMinutes = currentHour * 60 + currentMinute;
  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;

  if (startMinutes <= endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  } else {
    return currentMinutes >= startMinutes || currentMinutes < endMinutes;
  }
}

export function addMilliseconds(date: Date, milliseconds: number): Date {
  return new Date(date.getTime() + milliseconds);
}

export function addSeconds(date: Date, seconds: number): Date {
  return addMilliseconds(date, seconds * 1000);
}

export function addMinutes(date: Date, minutes: number): Date {
  return addMilliseconds(date, minutes * 60 * 1000);
}

export function addHours(date: Date, hours: number): Date {
  return addMilliseconds(date, hours * 60 * 60 * 1000);
}

export function addDays(date: Date, days: number): Date {
  return addMilliseconds(date, days * 24 * 60 * 60 * 1000);
}

export function isExpired(expiryDate: Date): boolean {
  return expiryDate < new Date();
}

export function getTimezoneOffset(timezone: string): number {
  const date = new Date();
  const utcDate = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
  const tzDate = new Date(date.toLocaleString('en-US', { timeZone: timezone }));
  return (tzDate.getTime() - utcDate.getTime()) / (60 * 1000);
}
