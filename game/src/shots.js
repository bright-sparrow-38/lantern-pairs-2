// Screenshot states (?shot=play|title|hint|clear&seed=N).
//
// Each state is reached by driving the real game: levels start through the
// same startLevel() the menu uses, finds go through judgeTap() at the
// differences' own centres, the hint through useHint(), and the clear
// screen by actually finding every difference. Nothing is posed or drawn
// by hand — the capture script just photographs states a player can reach.

import { judgeTap, useHint } from './input.js';

const TIER_ORDER = { subtle: 0, medium: 1, big: 2 };

// Find the n gentlest differences (subtle first), leaving the big,
// readable ones still hidden — the composition a good cover wants.
function findGentlest(game, n, now) {
  const open = game.diffs
    .filter((d) => !d.found)
    .sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier]);
  open.slice(0, n).forEach((d, i) => {
    judgeTap(game, d.x, d.y, now - (n - i) * 0.5);
  });
  game.particles = []; // let the burst finish before the shutter
}

export function setupShot(game, ui, shot, seed, startLevel, now) {
  if (shot === 'title') {
    startLevel(8, seed); // Market Street, 8 differences
    findGentlest(game, 4, now);
    game.timeLeft = 52;
    return;
  }
  if (shot === 'play') {
    startLevel(7, seed); // Festival Harbor, 7 differences
    findGentlest(game, 3, now);
    game.timeLeft = 47;
    return;
  }
  if (shot === 'hint') {
    startLevel(11, seed); // Market Street, 10 differences
    findGentlest(game, 4, now);
    useHint(game, now);
    game.hintUntil = now + 30; // hold the pulse for the shutter
    game.timeLeft = 41;
    return;
  }
  if (shot === 'clear') {
    startLevel(12, seed); // Lighthouse Point, 10 differences
    judgeTap(game, 596, 536, now - 3); // one honest mistake in the corner
    for (const d of game.diffs.slice()) {
      judgeTap(game, d.x, d.y, now - 1);
    }
    game.particles = [];
    game.timeLeft = 24;
    return;
  }
  // Unknown shot name: fall back to a fresh level 1.
  startLevel(1, seed);
}
