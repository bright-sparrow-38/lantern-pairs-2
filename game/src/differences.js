// The difference injector: turns one scene descriptor into a playable pair.
//
// The pool below is the game's whole vocabulary of hidden changes. Each
// entry knows its tier (big / medium / subtle), a player-facing label used
// by the narrative line ("Found: striped awning · paper lantern"), how to
// mutate a cloned descriptor, and where its hit circle sits. The injector
// draws from the pool to satisfy the level's tier quota with a seeded
// shuffle, so a level's changes are stable for its seed but different
// seeds deal different hands from the same pool.
//
// Solvability rules baked in here:
//   - every change mutates exactly one descriptor slot, so the pair can
//     never drift apart anywhere else;
//   - hit circles are generous (radius 34-52 scene units) and centred on
//     the changed element, so a fair tap always lands;
//   - changes never stack on the same slot twice in one level.

import { cloneScene } from './scenes.js';
import { shuffled } from './random.js';

const ALT_LANTERN = '#7a4fd0';
const ALT_SAIL = '#ff7ad9';
const ALT_HAT = '#22223a';

// Where the "extra cloud" appears: beside the sun, on whichever side of
// it keeps the cloud inside the picture.
function cloudSpot(s) {
  return { x: s.sun.x < 300 ? s.sun.x + 96 : s.sun.x - 92, y: s.sun.y + 28 };
}

// Each pool entry: apply(scene) mutates the clone; anchor(scene) returns
// the hit circle {x, y, r} in scene coordinates.
export const POOL = [
  // --- big: readable across the room, the backbone of early levels ---
  {
    id: 'sign-word', tier: 'big', label: 'the shop sign',
    apply: (s) => { s.sign.text = s.sign.altText; },
    anchor: (s) => ({ x: s.sign.x, y: s.sign.y, r: 52 }),
  },
  {
    id: 'crates-gone', tier: 'big', label: 'the crate stack',
    apply: (s) => { s.crates.n = 0; },
    anchor: (s) => ({ x: s.crates.x, y: s.crates.y - 16, r: 48 }),
  },
  {
    id: 'price-change', tier: 'big', label: 'the price board',
    apply: (s) => { s.price.val = s.price.altVal; },
    anchor: (s) => ({ x: s.price.x, y: s.price.y, r: 42 }),
  },
  {
    id: 'flag-gone', tier: 'big', label: 'the pennant flag',
    apply: (s) => { s.flag.present = false; },
    anchor: (s) => ({ x: s.flag.x + 16, y: s.flag.y + 12, r: 40 }),
  },
  // --- medium: a clear change that still hides in a busy scene ---
  {
    id: 'extra-cloud', tier: 'medium', label: 'a cloud by the sun',
    apply: (s) => { s.clouds.push({ x: cloudSpot(s).x, y: cloudSpot(s).y, s: 1.15 }); },
    anchor: (s) => ({ x: cloudSpot(s).x, y: cloudSpot(s).y, r: 42 }),
  },
  {
    id: 'sail-colour', tier: 'medium', label: 'a boat sail',
    apply: (s) => { if (s.boats[0]) s.boats[0].sail = ALT_SAIL; },
    anchor: (s) => (s.boats[0] ? { x: s.boats[0].x + 8, y: s.boats[0].y - 12, r: 38 } : null),
  },
  {
    id: 'barrel-gone', tier: 'medium', label: 'a barrel',
    apply: (s) => { s.barrels.n = Math.max(1, s.barrels.n - 1); },
    anchor: (s) => ({ x: s.barrels.x + 30, y: s.barrels.y, r: 38 }),
  },
  {
    id: 'bell-gone', tier: 'medium', label: 'the brass bell',
    apply: (s) => { s.bell.present = false; },
    anchor: (s) => ({ x: s.bell.x, y: s.bell.y, r: 36 }),
  },
  {
    id: 'sign-board-colour', tier: 'medium', label: 'the sign board',
    apply: (s) => { s.sign.board = s.sign.board === '#ffe3ec' ? '#fff7e0' : '#ffe3ec'; },
    anchor: (s) => ({ x: s.sign.x - s.sign.w / 2 + 16, y: s.sign.y, r: 34 }),
  },
  // --- subtle: colour and count changes for trained eyes ---
  {
    id: 'awning-swap', tier: 'subtle', label: 'the striped awning',
    apply: (s) => { const t = s.awningA.c1; s.awningA.c1 = s.awningA.c2 === '#fff3e0' ? '#ffd9a8' : s.awningA.c2; s.awningA.c2 = t === '#fff3e0' ? '#ffd9a8' : t; },
    anchor: (s) => ({ x: s.awningA.x + s.awningA.w / 2, y: s.awningA.y + 16, r: 40 }),
  },
  {
    id: 'lantern-colour', tier: 'subtle', label: 'a paper lantern',
    apply: (s) => { if (s.lanterns[2]) s.lanterns[2].color = ALT_LANTERN; },
    anchor: (s) => (s.lanterns[2] ? { x: s.lanterns[2].x, y: s.lanterns[2].y, r: 30 } : null),
  },
  {
    id: 'gull-gone', tier: 'subtle', label: 'a gull',
    apply: (s) => { s.gulls = s.gulls.slice(0, -1); },
    anchor: (s) => (s.gulls.length ? { x: s.gulls[s.gulls.length - 1].x, y: s.gulls[s.gulls.length - 1].y, r: 30 } : null),
  },
  {
    id: 'hat-colour', tier: 'subtle', label: "a visitor's hat",
    apply: (s) => { if (s.people[1]) s.people[1].hat = ALT_HAT; },
    anchor: (s) => (s.people[1] ? { x: s.people[1].x, y: s.people[1].y - s.people[1].h * 0.9, r: 28 } : null),
  },
  {
    id: 'window-lit', tier: 'subtle', label: 'a lit window',
    apply: (s) => { s.window.lit = !s.window.lit; },
    anchor: (s) => ({ x: s.window.x, y: s.window.y, r: 30 }),
  },
];

// Build a playable pair: returns the original scene, the mutated twin and
// the list of placed differences (each with id, tier, label, hit circle and
// a found flag the game flips as the player taps).
export function injectDifferences(scene, quota, rng) {
  const twin = cloneScene(scene);
  const placed = [];
  const used = new Set();
  for (const tier of ['big', 'medium', 'subtle']) {
    const want = quota[tier] || 0;
    if (want <= 0) continue;
    const candidates = shuffled(rng, POOL.filter((p) => p.tier === tier));
    let taken = 0;
    for (const entry of candidates) {
      if (taken >= want) break;
      if (used.has(entry.id)) continue;
      // The sign word and the sign board share one slot; never deal both.
      if (entry.id === 'sign-board-colour' && used.has('sign-word')) continue;
      if (entry.id === 'sign-word' && used.has('sign-board-colour')) continue;
      const anchor = entry.anchor(scene);
      if (!anchor) continue; // slot absent in this theme (e.g. no boats)
      entry.apply(twin);
      used.add(entry.id);
      placed.push({
        id: entry.id,
        tier: entry.tier,
        label: entry.label,
        x: anchor.x,
        y: anchor.y,
        r: anchor.r,
        found: false,
        foundAt: 0,
      });
      taken++;
    }
  }
  return { original: scene, twin, diffs: placed };
}

// Find the unfound difference a tap at scene coordinates (x, y) hits, if
// any. A small grace margin keeps near-miss taps on small elements fair.
export function diffAt(diffs, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const d of diffs) {
    if (d.found) continue;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r + 8 && dist < bestDist) {
      best = d;
      bestDist = dist;
    }
  }
  return best;
}
