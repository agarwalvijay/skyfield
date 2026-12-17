import { describe, expect, it } from "vitest";
import { currentHours, type HourlyPeriod } from "@/lib/nws";

// 2026-12-16: at 6:52pm the hourly strip read "Now, 6p, 7p": a copy fetched
// in the 5pm hour was still showing, with its first entry labeled "Now".
const period = (startHour: number) =>
  ({
    startTime: `2026-12-16T${startHour}:00:00-06:00`,
    endTime: `2026-12-16T${startHour + 1}:00:00-06:00`,
  }) as HourlyPeriod;

const cached = [17, 18, 19, 20].map(period);
const starts = (at: string) =>
  currentHours(cached, Date.parse(at)).map((p) => Number(p.startTime.slice(11, 13)));

describe("currentHours", () => {
  it("drops finished hours from a stale copy", () => {
    expect(starts("2026-12-16T18:52:00-06:00")).toEqual([18, 19, 20]);
  });

  it("moves on exactly at the top of the hour", () => {
    expect(starts("2026-12-16T18:59:59-06:00")[0]).toBe(18);
    expect(starts("2026-12-16T19:00:00-06:00")[0]).toBe(19);
  });

  it("leaves a fresh copy alone", () => {
    expect(starts("2026-12-16T17:10:00-06:00")).toEqual([17, 18, 19, 20]);
  });
});
