/**
 * Window during which the home page wears its Christmas dress (festive banner,
 * snowfall, "claim your free copy" calls to action) for the reading gift at
 * /arc. Dates are inclusive and read in UTC. Outside the window the home page
 * renders exactly as it does the rest of the year — the /arc page itself is
 * unaffected.
 *
 * Ends on Epiphany (6 January). Move these dates to run the gift again.
 */
export const GIFT_SEASON_START = "2026-12-01";
export const GIFT_SEASON_END = "2027-01-06";

export function isGiftSeason(now: Date = new Date()): boolean {
  const today = now.toISOString().slice(0, 10);
  return today >= GIFT_SEASON_START && today <= GIFT_SEASON_END;
}
