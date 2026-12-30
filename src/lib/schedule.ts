import { toZonedTime, fromZonedTime } from "date-fns-tz";

export type Cadence = "daily" | "weekly";

export type ScheduleUser = {
  timezone: string;
  deliveryHour: number;
  deliveryMinute: number;
  cadence: Cadence;
  weeklyDay: number;
  lastSentOn: string | null;
};

export function localDateKey(now: Date, timezone: string): string {
  const zoned = toZonedTime(now, timezone);
  const y = zoned.getFullYear();
  const m = String(zoned.getMonth() + 1).padStart(2, "0");
  const d = String(zoned.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function localWeekday(now: Date, timezone: string): number {
  return toZonedTime(now, timezone).getDay();
}

export function minutesSinceMidnight(now: Date, timezone: string): number {
  const zoned = toZonedTime(now, timezone);
  return zoned.getHours() * 60 + zoned.getMinutes();
}

export function isDue(user: ScheduleUser, now: Date, windowMinutes = 15): boolean {
  const today = localDateKey(now, user.timezone);
  if (user.lastSentOn === today) return false;
  if (user.cadence === "weekly" && localWeekday(now, user.timezone) !== user.weeklyDay) {
    return false;
  }
  const target = user.deliveryHour * 60 + user.deliveryMinute;
  const current = minutesSinceMidnight(now, user.timezone);
  const delta = current - target;
  return delta >= 0 && delta < windowMinutes;
}

export function nextDeliveryAt(user: ScheduleUser, now: Date): Date {
  const tz = user.timezone || "UTC";
  for (let i = 0; i < 8; i += 1) {
    const probe = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
    const zoned = toZonedTime(probe, tz);
    if (user.cadence === "weekly" && zoned.getDay() !== user.weeklyDay && i > 0) {
      continue;
    }
    const localStamp = `${zoned.getFullYear()}-${String(zoned.getMonth() + 1).padStart(2, "0")}-${String(zoned.getDate()).padStart(2, "0")}T${String(user.deliveryHour).padStart(2, "0")}:${String(user.deliveryMinute).padStart(2, "0")}:00`;
    const utc = fromZonedTime(localStamp, tz);
    if (utc.getTime() > now.getTime() + 30_000) {
      if (user.cadence === "weekly" && toZonedTime(utc, tz).getDay() !== user.weeklyDay) {
        continue;
      }
      return utc;
    }
  }
  return new Date(now.getTime() + 24 * 60 * 60 * 1000);
}

export function formatEditionDate(date: Date, locale: string, timezone: string): string {
  return new Intl.DateTimeFormat(locale === "pt-BR" ? "pt-BR" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: timezone,
  }).format(date);
}

export function editionTitle(date: Date, timezone: string): string {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: timezone,
  }).format(date);
  return `Kindle Letter - ${formatted}`;
}
