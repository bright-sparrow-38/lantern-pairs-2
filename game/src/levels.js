// Level curve for Lantern Pairs: twelve hand-tuned levels plus a daily scene.
//
// The curve moves three knobs at once:
//   - how many differences hide in the pair (3 -> 10),
//   - how long the player has (120s -> 60s),
//   - the tier mix of the injected differences. Early levels lean on big,
//     unmissable changes (a whole sign word, a vanished crate stack); late
//     levels shift the weight onto subtle ones (a recoloured lantern, one
//     gull fewer) so the same eyes have to work harder.
//
// Themes cycle through the three scene families so consecutive levels never
// look alike. The daily scene is seeded by the calendar date and always
// carries seven differences at a mid-curve mix.

export const THEMES = [
  { id: 'harbor', name: 'Festival Harbor' },
  { id: 'market', name: 'Market Street' },
  { id: 'lighthouse', name: 'Lighthouse Point' },
];

// quota: how many differences of each tier the injector must place.
export const LEVELS = [
  { n: 1, diffs: 3, time: 120, quota: { big: 2, medium: 1, subtle: 0 } },
  { n: 2, diffs: 4, time: 115, quota: { big: 2, medium: 1, subtle: 1 } },
  { n: 3, diffs: 4, time: 110, quota: { big: 2, medium: 1, subtle: 1 } },
  { n: 4, diffs: 5, time: 104, quota: { big: 2, medium: 2, subtle: 1 } },
  { n: 5, diffs: 6, time: 99, quota: { big: 3, medium: 2, subtle: 1 } },
  { n: 6, diffs: 6, time: 94, quota: { big: 2, medium: 2, subtle: 2 } },
  { n: 7, diffs: 7, time: 88, quota: { big: 3, medium: 2, subtle: 2 } },
  { n: 8, diffs: 8, time: 83, quota: { big: 3, medium: 2, subtle: 3 } },
  { n: 9, diffs: 8, time: 77, quota: { big: 2, medium: 3, subtle: 3 } },
  { n: 10, diffs: 9, time: 72, quota: { big: 3, medium: 3, subtle: 3 } },
  { n: 11, diffs: 10, time: 66, quota: { big: 3, medium: 3, subtle: 4 } },
  { n: 12, diffs: 10, time: 60, quota: { big: 2, medium: 3, subtle: 5 } },
];

export function levelDef(n) {
  return LEVELS[Math.max(1, Math.min(LEVELS.length, n)) - 1];
}

export function themeForLevel(n) {
  return THEMES[(n - 1) % THEMES.length];
}

// The daily scene: same seven-difference mix for everyone on a given date.
export const DAILY = { diffs: 7, time: 90, quota: { big: 3, medium: 2, subtle: 2 } };

export function dailySeed(date = new Date()) {
  return date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate();
}

export function dailyTheme(date = new Date()) {
  return THEMES[dailySeed(date) % THEMES.length];
}

// Star/grade judging for a cleared level. Speed and accuracy both count:
// a flawless fast clear earns S, a slow scrappy one still clears with C.
export function gradeFor({ timeLeft, timeTotal, mistakes }) {
  const ratio = timeTotal > 0 ? timeLeft / timeTotal : 0;
  if (mistakes === 0 && ratio >= 0.4) return { grade: 'S', stars: 3 };
  if (mistakes <= 1 && ratio >= 0.25) return { grade: 'A', stars: 3 };
  if (mistakes <= 3 && ratio >= 0.12) return { grade: 'B', stars: 2 };
  return { grade: 'C', stars: 1 };
}

// Points for one find: base 100, plus 25 per combo step (capped), so a
// clean streak visibly out-earns scattered tapping.
export function pointsFor(combo) {
  return 100 + 25 * Math.min(combo, 8);
}

export const MISTAKE_TIME_PENALTY = 5; // seconds docked per wrong tap
export const HINTS_PER_LEVEL = 2;
