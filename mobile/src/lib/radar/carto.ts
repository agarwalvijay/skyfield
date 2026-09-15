/**
 * CARTO basemap raster tiles (used by the radar map on both web and mobile).
 *
 * As of 2026-09 CARTO requires an API key on the basemap tile endpoints,
 * appended as a `?key=` query param. This is a *public* client credential — it
 * ships inside every tile request from the web PWA and the mobile app, so there
 * is no way to hide it in the client; CARTO restricts it by domain/usage on
 * their side instead. Keeping it here (one source of truth) rather than in each
 * platform's baseStyle so the key and basemap paths never drift apart.
 */

const CARTO_KEY = "cb1_3m99_1_4443270886b8e92c75bd5250";

const BASEMAP_PATH: Record<string, string> = {
  dark: "dark_all",
  light: "light_all",
  voyager: "rastertiles/voyager",
};

/** Attribution required by CARTO (https://carto.com/attribution/) and OSM.
 *  Rendered as HTML by both the web AttributionControl and the native map's
 *  attribution dialog, which turn the anchors into tappable links. */
export const CARTO_ATTRIBUTION =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>';

/** MapLibre raster `tiles` templates for a CARTO basemap, keyed. Unknown
 *  basemap ids fall back to the dark theme. */
export function cartoTiles(basemap: string): string[] {
  const path = BASEMAP_PATH[basemap] ?? BASEMAP_PATH.dark;
  return [`https://basemaps.cartocdn.com/${path}/{z}/{x}/{y}.png?key=${CARTO_KEY}`];
}
