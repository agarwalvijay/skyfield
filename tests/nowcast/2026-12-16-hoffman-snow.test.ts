import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Offline regression for the 2026-12-16 "Intense rain now" false alarm: a trace
// snow echo read as an extreme storm core. See fixtures/.../CASE.md. Serves the
// tile variant the code actually asks for, so asking for the snow palette again
// brings the bug back and fails here.

const H = vi.hoisted(() => ({ frames: [] as Array<[number, string]> }));

vi.mock("@/lib/radar/rainviewer", () => ({
  getRadarFrames: vi.fn(async () => ({
    host: "https://tilecache.rainviewer.com",
    frames: H.frames.map(([time, id]) => ({ time, path: `/v2/radar/${id}`, forecast: false })),
  })),
}));

import { getRadarNowcast } from "@/lib/nowcast/radar";
import { pixelLevel } from "@/lib/radar/intensity";
import { decodePng } from "@/lib/radar/sampleTile";

const DIR = resolve(__dirname, "fixtures/2026-12-16-hoffman-snow");
const meta = JSON.parse(readFileSync(resolve(DIR, "tiles.json"), "utf8"));
const NOW_MS = (meta.frames[meta.frames.length - 1][0] + 120) * 1000; // 18:52 CST
const latestId: string = meta.frames[meta.frames.length - 1][1];

const tileBytes = (id: string, opts: string) =>
  new Uint8Array(readFileSync(resolve(DIR, "tiles", `${id}_${opts}.png`)));

/** Center lat/lon of a z7 tile pixel. */
function pointFor(px: number, py: number) {
  const n = 2 ** meta.z;
  const lon = ((meta.x + (px + 0.5) / 256) / n) * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (meta.y + (py + 0.5) / 256)) / n))) * 180) / Math.PI;
  return { lat, lon };
}

describe("2026-12-16 trace snow read as intense rain", () => {
  beforeEach(() => {
    H.frames = meta.frames;
    vi.spyOn(Date, "now").mockReturnValue(NOW_MS);
    vi.stubGlobal("fetch", async (url: string) => {
      const m = String(url).match(/\/v2\/radar\/([a-z0-9]+)\/.*\/4\/(\d_\d)\.png$/);
      if (!m) throw new Error(`unexpected fetch ${url}`);
      return new Response(tileBytes(m[1], m[2]));
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("reports no precip at the point", async () => {
    const nc = (await getRadarNowcast(meta.point))!;
    expect(nc.radarLevel).toBe(0);
    expect(nc.precipitatingNow).toBe(false);
    expect(nc.intervals.every((iv) => !iv.wet)).toBe(true);
    expect(nc.summary).not.toMatch(/intense|heavy|rain now/i);
  });

  it("calls a real snow echo light snow, not rain", async () => {
    // Solid 3×3 echo in the rain palette that the snow palette recolors.
    const rain = decodePng(tileBytes(latestId, "0_0"))!;
    const snow = decodePng(tileBytes(latestId, "0_1"))!;
    let spot: { x: number; y: number } | null = null;
    for (let y = 4; y < 252 && !spot; y++) {
      for (let x = 4; x < 252 && !spot; x++) {
        let ok = true;
        for (let oy = -2; oy <= 2 && ok; oy++) {
          for (let ox = -2; ox <= 2 && ok; ox++) {
            const c = rain.at(x + ox, y + oy);
            const lvl = pixelLevel(c);
            if (lvl > 1) ok = false;
            if (Math.abs(ox) <= 1 && Math.abs(oy) <= 1) {
              if (lvl !== 1 || c.join() === snow.at(x + ox, y + oy).join()) ok = false;
            }
          }
        }
        if (ok) spot = { x, y };
      }
    }
    expect(spot).not.toBeNull();

    const nc = (await getRadarNowcast(pointFor(spot!.x, spot!.y)))!;
    expect(nc.radarLevel).toBe(1);
    expect(nc.type).toBe("snow");
    expect(nc.summary).toMatch(/^Light snow now/);
  });
});
