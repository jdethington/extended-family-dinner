// Time helpers: convert between wall-clock times in a named
// timezone and UTC instants, using the Intl API.

// Offset of a timezone at a given instant, in milliseconds.
function timezoneOffsetMs(timeZone: string, date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return asUtc - date.getTime();
}

// Convert a datetime-local value ("2027-01-17T18:00") in the
// given timezone to the UTC instant it represents.
export function zonedTimeToUtc(localValue: string, timeZone: string): Date {
  const naiveUtc = new Date(`${localValue}:00Z`);
  const offset = timezoneOffsetMs(timeZone, naiveUtc);
  return new Date(naiveUtc.getTime() - offset);
}

// Format an instant in a timezone for display.
export function formatInTimezone(date: Date, timeZone: string): string {
  return date.toLocaleString("en-US", {
    timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// Common US timezones for the select; the user's own timezone is
// added by the form if missing.
export const COMMON_TIMEZONES = [
  "America/Phoenix",
  "America/Denver",
  "America/Los_Angeles",
  "America/Chicago",
  "America/New_York",
  "America/Anchorage",
  "Pacific/Honolulu",
];

// Date ("2027-01-17") and time ("18:00") strings for an instant
// in a timezone, for prefilling form inputs.
export function zonedDateTimeParts(
  date: Date,
  timeZone: string,
): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}
