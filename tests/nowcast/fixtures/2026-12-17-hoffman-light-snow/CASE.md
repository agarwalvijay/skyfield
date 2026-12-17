# 2026-12-17 ~7:35am CST — Hoffman Estates, IL — snowing, card said "arriving in ~20 min"

**Symptom.** Steady light snow (station: "Light Snow and Fog/Mist", 29°F) and
the radar map blue over the whole area. The card read **"Light snow reaching you
in ~20 min"**: six solid past bars, then a dry "Now" and +10, then wet again.

**Cause.** Since the 2026-12-16 fix, intensity comes from the rain palette
(`4/0_0`), whose lowest band (~0–14 dBZ) is a faint tan that `pixelLevel` gates
out as not actionable. That's right for rain, but light snow is far less
reflective than rain at the same rate and often sits there. At 7:30 the pixels
at the point were tan at alpha 170–180 (about 11–13 dBZ); in earlier frames the
neighborhood just touched the light-blue band, so they read wet.

## The fix

`echoLevel(rain, snow)` in `mobile/src/lib/radar/intensity.ts`: a level-0
rain-palette pixel counts as **light (1)** when the snow palette recolors it
(radar says snow) and its alpha is at least `SNOW_LIGHT_MIN_ALPHA = 170`, the
top ~3 dBZ steps below light. `radar.ts` now fetches both palettes for every
frame and samples through `echoLevel`.

The cutoff is a judgment call calibrated on two cases:
- 2026-12-17 (this one, snowing): 170–190 at the point.
- 2026-12-16 (not snowing): at most 94 at the reported point; 160 at the
  stand-in test point, which stays dry, so that case's test is unchanged.

Replayed at the reported location: **"Light snow now — continuing"**, every bar
light snow.

## Files
- `tiles/<rainviewer-id>_0_0.png` / `_0_1.png`: both palettes, 06:30 → 07:30 CST, z7/32/47.
- `now-screen-snow-arriving.png`, `radar-7-30am.png`: the reported screenshots.
- Test: `tests/nowcast/2026-12-17-hoffman-light-snow.test.ts`

Privacy: the test uses the same public stand-in point as the earlier fixtures,
but the screenshots show the reported location on the map.
