// Seeded pseudo-random generator (mulberry32). Every scene and every round of
// difference injection is derived from one integer seed, so a level always
// rebuilds identically: the pair of pictures, the hidden changes and the
// screenshot states are reproducible run after run.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Integer in [lo, hi], inclusive.
export function randInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

// Float in [lo, hi).
export function randFloat(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Fisher-Yates shuffle driven by the seeded rng; returns a new array.
export function shuffled(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

// Mix several integers into one seed (level number, theme index, day stamp...).
export function mixSeed(...parts) {
  let h = 2166136261;
  for (const p of parts) {
    h ^= (p | 0) & 0xffffffff;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
  }
  return h >>> 0;
}
