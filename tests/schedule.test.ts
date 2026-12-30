import { describe, expect, it } from "vitest";
import { isDue, localDateKey, nextDeliveryAt } from "../src/lib/schedule";

describe("timezone scheduling", () => {
  const user = {
    timezone: "America/Bahia",
    deliveryHour: 6,
    deliveryMinute: 0,
    cadence: "daily" as const,
    weeklyDay: 1,
    lastSentOn: null,
  };

  it("is due at 6:00 in Salvador and not at 5:00", () => {
    const due = new Date("2026-12-30T09:05:00.000Z"); // 06:05 in Bahia (UTC-3)
    const early = new Date("2026-12-30T08:00:00.000Z"); // 05:00 in Bahia
    expect(isDue(user, due)).toBe(true);
    expect(isDue(user, early)).toBe(false);
  });

  it("does not send twice on the same local day", () => {
    const due = new Date("2026-12-30T09:05:00.000Z");
    expect(isDue({ ...user, lastSentOn: localDateKey(due, user.timezone) }, due)).toBe(false);
  });

  it("respects weekly cadence", () => {
    const wednesday = new Date("2026-12-30T09:05:00.000Z");
    expect(isDue({ ...user, cadence: "weekly", weeklyDay: 1 }, wednesday)).toBe(false);
    expect(isDue({ ...user, cadence: "weekly", weeklyDay: 3 }, wednesday)).toBe(true);
  });

  it("computes the next local morning across timezones", () => {
    const now = new Date("2026-12-30T12:00:00.000Z");
    const next = nextDeliveryAt(user, now);
    expect(next.getTime()).toBeGreaterThan(now.getTime());
    expect(localDateKey(next, "America/Bahia")).toBe("2026-12-31");
  });
});
