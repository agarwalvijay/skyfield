/**
 * Map a RainViewer radar pixel (color scheme 4) to a coarse intensity level.
 * We don't need exact dBZ — just light → intense, plus "none".
 */
export type RainLevel = 0 | 1 | 2 | 3 | 4; // none, light, moderate, heavy, intense

export function pixelLevel([r, g, b, a]: [number, number, number, number]): RainLevel {
  if (a < 40) return 0; // transparent / faint anti-alias edge = no echo

  // RAIN palette only (RainViewer snow flag OFF). The snow palette runs the other
  // way — near-white is its faintest echo — and would read as "intense" here.

  // EXTREME band — the heaviest returns sit ABOVE red in scheme 4 as
  // magenta/pink/purple and white cores. These must be checked FIRST: pink is
  // high-red+high-blue (so it sneaks past the red/orange/blue tests and used to
  // fall through to "light"), and white is zero-saturation (so the gate below
  // used to drop it as "no echo"). Both badly under-report violent storms.
  if (r >= 200 && g >= 200 && b >= 200) return 4; // white / near-white core
  if (r >= 165 && b >= 120 && g < 165 && b > g) return 4; // magenta / pink / purple

  // Low-saturation pixels are NOT real precip and are gated out before the ramp:
  //   • grey halos (r≈g≈b, sat <30) — smoothing/basemap bleed at echo edges
  //   • pale tan/olive haze (e.g. (218,204,147), sat ~71) — RainViewer's lowest
  //     sub-precipitation band that blankets huge "clear" areas; not actionable.
  // Every genuine precip color (blue/cyan/yellow/orange/red) has sat ≥ ~100.
  if (Math.max(r, g, b) - Math.min(r, g, b) < 90) return 0;

  // RainViewer color-scheme 4 ramp (calibrated from the live palette — note it
  // has NO green band): blue/cyan → yellow → orange → red.
  //   blue/cyan  (0,163,224)…(136,221,238), B ≥ R   → light
  //   yellow     (255,224,0)…                        → moderate
  //   orange     (255,129,0)…(255,159,0)             → heavy
  //   red        (193,0,0)…(242,54,0), G & B ≈ 0     → intense
  if (r >= 180 && g < 80 && b < 80) return 4; // saturated red = intense
  if (r >= 230 && b < 90) return g >= 165 ? 2 : 3; // yellow=mod, orange=heavy
  if (b >= 100 && b >= r) return 1; // blue / cyan = light
  // Anything else — pale/desaturated edge blends — is a low-confidence echo
  // edge. Never escalate an ambiguous warm-ish color to heavy; call it light.
  return 1;
}

/**
 * Rain-palette alpha from which a sub-precip echo counts as LIGHT SNOW, when the
 * snow palette marks it as snow. The rain palette draws ~0–14 dBZ as a faint
 * tan band whose alpha rises ~10 per dBZ to 190 just below light blue. For rain
 * that band is not actionable, but light snow lives there: snow is far less
 * reflective than rain at the same rate. 170 ≈ the top three dBZ steps.
 * Calibrated on two Hoffman Estates cases: 2026-12-17 (snowing, per station,
 * at 170–190) and 2026-12-16 (not snowing, ≤94 at the point).
 */
export const SNOW_LIGHT_MIN_ALPHA = 170;

/**
 * Level for one pixel, given the same pixel from both RainViewer palettes:
 * `rain` (snow flag off; drives intensity) and `snow` (snow flag on; only used
 * to recognise snow, which is the only thing it recolors). Without `snow` this
 * is exactly `pixelLevel`.
 */
export function echoLevel(
  rain: [number, number, number, number],
  snow: [number, number, number, number] | null,
): RainLevel {
  const level = pixelLevel(rain);
  if (level > 0 || !snow) return level;
  const isSnow = rain.some((v, i) => v !== snow[i]);
  return isSnow && rain[3] >= SNOW_LIGHT_MIN_ALPHA ? 1 : 0;
}

export function levelWord(level: RainLevel): string {
  switch (level) {
    case 4:
      return "intense";
    case 3:
      return "heavy";
    case 2:
      return "moderate";
    case 1:
      return "light";
    default:
      return "no";
  }
}
