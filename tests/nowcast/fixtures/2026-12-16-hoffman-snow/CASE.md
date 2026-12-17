# 2026-12-16 ~6:52pm CST — Hoffman Estates, IL — "Intense rain now" with no rain

**Symptom.** 28°F and nothing falling. The card said **"Intense rain now —
clearing in ~10 min"** with two full-height bars (6:20 and 6:50), and the
headline said **"Heavy Snow"**. The radar map showed only a faint wisp nearby.

**Cause.** Sampling fetched `4/0_1` tiles. The trailing `1` is RainViewer's snow
flag, which recolors snow with a separate palette where **near-white is the
faintest echo**. The pixels at the point were about `(200,255,255)` at 25–50%
alpha. `pixelLevel` is calibrated for the rain palette, where near-white is the
most extreme core, so a trace echo read as level 4. The same pixels in the rain
palette (`4/0_0`) are `(124,117,101)`: the sub-precip haze we gate out.

Over the 13 frames available that evening, all 12,934 pixels in this tile that
read "intense" in the snow palette were level 0 in the rain palette.

## The fix (`mobile/src/lib/nowcast/radar.ts`)

1. Sample intensity from `4/0_0`, so one palette covers rain and snow.
2. `echoType` compares the newest frame in both palettes. Rain is identical in
   both and only snow is recolored, so a difference means snow. The card now says
   "snow" from the radar even when the model has no precip to supply a type.

Tradeoff: snow below the light-rain threshold (~15 dBZ) reads as no radar precip.
The headline then falls back to the station report, which does report light snow.

## Files
- `tiles/<rainviewer-id>_0_0.png` (rain palette), `_0_1.png` (snow palette),
  17:50 → 18:50 CST, z7/32/47.
- Test: `tests/nowcast/2026-12-16-hoffman-snow.test.ts`

- `now-screen-intense-rain.png`, `radar-6-20pm.png` … `radar-6-50pm.png`: the
  reported screenshots.

Privacy: the test uses the same public point as the 2026-06-26 fixture, but the
screenshots show the reported location on the map (as in the tornado fixture).
