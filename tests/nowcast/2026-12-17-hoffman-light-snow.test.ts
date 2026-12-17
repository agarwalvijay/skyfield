import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Offline regression for 2026-12-17 ~7:35am CST: light snow falling (station:
// "Light Snow and Fog/Mist"), yet the card read "Light snow reaching you in
// ~20 min" with a dry "Now". See fixtures/.../CASE.md. Serves the tile variant
// the code asks for, in both palettes.

const H = vi.hoisted(() => ({ frames: [] as Array<[number, string]> }));

vi.mock("@/lib/radar/rainviewer", () => ({
  getRadarFrames: vi.fn(async () => ({
    host: "https://tilecache.rainviewer.com",
    frames: H.frames.map(([time, id]) => ({ time, path: `/v2/radar/${id}`, forecast: false })),
  })),
}));

import { getRadarNowcast } from "@/lib/nowcast/radar";

const DIR = resolve(__dirname, "fixtures/2026-12-17-hoffman-light-snow");
const meta = JSON.parse(readFileSync(resolve(DIR, "tiles.json"), "utf8"));
const NOW_MS = (meta.frames[meta.frames.length - 1][0] + 300) * 1000; // 07:35 CST

describe("2026-12-17 light snow just under the light-rain threshold", () => {
  beforeEach(() => {
    H.frames = meta.frames;
    vi.spyOn(Date, "now").mockReturnValue(NOW_MS);
    vi.stubGlobal("fetch", async (url: string) => {
      const m = String(url).match(/\/v2\/radar\/([a-z0-9]+)\/.*\/4\/(\d_\d)\.png$/);
      if (!m) throw new Error(`unexpected fetch ${url}`);
      return new Response(readFileSync(resolve(DIR, "tiles", `${m[1]}_${m[2]}.png`)));
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("reads light snow now, not arriving later", async () => {
    const nc = (await getRadarNowcast(meta.point))!;
    expect(nc.radarLevel).toBe(1);
    expect(nc.precipitatingNow).toBe(true);
    expect(nc.type).toBe("snow");
    expect(nc.summary).toMatch(/^Light snow now/);
    expect(nc.summary).not.toMatch(/reaching you/);
  });

  it("keeps the whole past hour wet (no dry gaps in steady snow)", async () => {
    const nc = (await getRadarNowcast(meta.point))!;
    const past = nc.intervals.filter((iv) => !iv.estimated);
    expect(past.every((iv) => iv.wet && iv.type === "snow")).toBe(true);
    expect(past.every((iv) => iv.precipMm === 1)).toBe(true); // light, never inflated
  });
});
