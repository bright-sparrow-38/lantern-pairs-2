// Scene builder and painter for Lantern Pairs.
//
// A scene is a plain descriptor object: every element the difference
// injector can touch (the sign, the price board, the crate stack, the
// pennant, the lanterns, the gulls...) is a named slot with its position
// and appearance decided by the seeded rng. The left picture is painted
// from the descriptor as built; the right picture is painted from a clone
// with a few slots mutated. Because both sides go through the same painter,
// the only differences on screen are exactly the injected ones, and each
// injected difference knows the circle it occupies.
//
// Three bright, saturated daytime themes share the slot vocabulary:
// Festival Harbor, Market Street and Lighthouse Point. All art is
// procedural canvas drawing — no image, font or network assets.

import { makeRng, randFloat, randInt, pick } from './random.js';

export const SCENE_W = 600;
export const SCENE_H = 540;

const LANTERN_COLORS = ['#ff5d5d', '#ffb340', '#ffd93b', '#5dd39e', '#4db2ff', '#ff7ad9'];
const HAT_COLORS = ['#e84a4a', '#2f9e6e', '#3a7bd5', '#f2a03d', '#8e5bd6'];
const SHIRT_COLORS = ['#ff8c42', '#4db2ff', '#ffd93b', '#ff6b9d', '#5dd39e', '#f4f1de'];
const SKIN_TONES = ['#ffd9b3', '#f2b98a', '#c97e4f', '#8a5a3b'];

function lanternString(rng, x0, y0, x1, y1, sag, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag;
    out.push({ x, y, color: pick(rng, LANTERN_COLORS), r: randFloat(rng, 9, 12) });
  }
  return out;
}

function makePeople(rng, spots) {
  return spots.map(([x, y]) => ({
    x,
    y,
    hat: pick(rng, HAT_COLORS),
    shirt: pick(rng, SHIRT_COLORS),
    skin: pick(rng, SKIN_TONES),
    h: randFloat(rng, 42, 52),
  }));
}

function makeClouds(rng, n, yLo, yHi) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({ x: randFloat(rng, 50, 550), y: randFloat(rng, yLo, yHi), s: randFloat(rng, 0.8, 1.5) });
  }
  return out;
}

function makeGulls(rng, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({ x: randFloat(rng, 40, 560), y: randFloat(rng, 40, 190), s: randFloat(rng, 0.8, 1.3), flip: rng() < 0.5 });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Descriptor builders, one per theme. Slot names are shared so the injector
// and the painter helpers stay theme-agnostic where they can.
// ---------------------------------------------------------------------------

function buildHarbor(rng) {
  return {
    theme: 'harbor',
    sun: { x: 498, y: 74, r: 30 },
    clouds: makeClouds(rng, 4, 36, 140),
    gulls: makeGulls(rng, 4),
    boats: [
      { x: 452, y: 340, sail: '#ffffff', hull: '#e84a4a' },
      { x: 232, y: 384, sail: '#ffe9a8', hull: '#3a7bd5' },
    ],
    sign: { text: 'FRESH FISH', altText: 'FRESH CRAB', x: 116, y: 270, w: 178, h: 42, board: '#fff7e0', ink: '#b83a2e' },
    price: { val: 12, altVal: 17, x: 190, y: 448 },
    crates: { x: 66, y: 492, n: 3 },
    flag: { x: 212, y: 252, color: '#e84a4a', present: true },
    awningA: { x: 24, y: 298, w: 184, c1: '#e84a4a', c2: '#fff3e0' },
    awningB: { x: 252, y: 314, w: 164, c1: '#2f9e6e', c2: '#fff3e0' },
    barrels: { x: 404, y: 492, n: 3 },
    bell: { x: 302, y: 394, present: true },
    window: { x: 500, y: 372, lit: false },
    lanterns: [
      ...lanternString(rng, 10, 96, 300, 70, 26, 7),
      ...lanternString(rng, 300, 70, 470, 120, 22, 5),
    ],
    people: makePeople(rng, [[152, 512], [302, 520], [462, 508]]),
  };
}

function buildMarket(rng) {
  return {
    theme: 'market',
    sun: { x: 82, y: 66, r: 28 },
    clouds: makeClouds(rng, 3, 30, 110),
    gulls: makeGulls(rng, 3),
    boats: [],
    sign: { text: 'FRESH BREAD', altText: 'FRESH CAKES', x: 300, y: 192, w: 228, h: 44, board: '#fff7e0', ink: '#8a5a1e' },
    price: { val: 12, altVal: 17, x: 176, y: 452 },
    crates: { x: 92, y: 488, n: 3 },
    flag: { x: 300, y: 120, color: '#3a7bd5', present: true },
    awningA: { x: 36, y: 300, w: 170, c1: '#f2a03d', c2: '#fff3e0' },
    awningB: { x: 394, y: 300, w: 170, c1: '#e84a4a', c2: '#fff3e0' },
    barrels: { x: 508, y: 490, n: 3 },
    bell: { x: 434, y: 392, present: true },
    window: { x: 300, y: 262, lit: false },
    lanterns: [
      ...lanternString(rng, 6, 150, 300, 128, 30, 7),
      ...lanternString(rng, 300, 128, 594, 150, 30, 7),
    ],
    people: makePeople(rng, [[130, 514], [248, 522], [362, 514], [478, 520]]),
  };
}

function buildLighthouse(rng) {
  return {
    theme: 'lighthouse',
    sun: { x: 92, y: 72, r: 29 },
    clouds: makeClouds(rng, 4, 34, 150),
    gulls: makeGulls(rng, 5),
    boats: [
      { x: 424, y: 364, sail: '#ffffff', hull: '#2f9e6e' },
      { x: 528, y: 400, sail: '#ffd9e8', hull: '#e84a4a' },
    ],
    sign: { text: 'BOAT HIRE', altText: 'BOAT RENT', x: 224, y: 314, w: 164, h: 40, board: '#e8f6ff', ink: '#1d5f8a' },
    price: { val: 12, altVal: 17, x: 322, y: 466 },
    crates: { x: 368, y: 502, n: 3 },
    flag: { x: 268, y: 294, color: '#f2a03d', present: true },
    awningA: { x: 178, y: 352, w: 120, c1: '#3a7bd5', c2: '#fff3e0' },
    awningB: { x: 470, y: 452, w: 110, c1: '#e84a4a', c2: '#fff3e0' },
    barrels: { x: 488, y: 508, n: 3 },
    bell: { x: 546, y: 444, present: true },
    window: { x: 224, y: 372, lit: false },
    lanterns: lanternString(rng, 150, 150, 300, 210, 26, 6),
    people: makePeople(rng, [[330, 522], [440, 528]]),
  };
}

const BUILDERS = { harbor: buildHarbor, market: buildMarket, lighthouse: buildLighthouse };

export function buildScene(themeId, seed) {
  const rng = makeRng(seed);
  return BUILDERS[themeId](rng);
}

export function cloneScene(scene) {
  return JSON.parse(JSON.stringify(scene));
}

// ---------------------------------------------------------------------------
// Painting helpers
// ---------------------------------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSun(ctx, sun) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,190,40,0.85)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(sun.x + Math.cos(a) * (sun.r + 6), sun.y + Math.sin(a) * (sun.r + 6));
    ctx.lineTo(sun.x + Math.cos(a) * (sun.r + 20), sun.y + Math.sin(a) * (sun.r + 20));
    ctx.stroke();
  }
  circle(ctx, sun.x, sun.y, sun.r, '#ffd93b');
  circle(ctx, sun.x, sun.y, sun.r - 7, '#ffe873');
  ctx.restore();
}

function drawCloud(ctx, c) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  const s = c.s;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 20 * s, 0, Math.PI * 2);
  ctx.arc(c.x + 22 * s, c.y + 4 * s, 15 * s, 0, Math.PI * 2);
  ctx.arc(c.x - 22 * s, c.y + 5 * s, 14 * s, 0, Math.PI * 2);
  ctx.arc(c.x + 2 * s, c.y - 9 * s, 14 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGull(ctx, g) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.scale(g.flip ? -g.s : g.s, g.s);
  ctx.strokeStyle = '#33506b';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-13, 2);
  ctx.quadraticCurveTo(-5, -6, 0, 0);
  ctx.quadraticCurveTo(5, -6, 13, 2);
  ctx.stroke();
  ctx.restore();
}

function drawLantern(ctx, l) {
  ctx.save();
  ctx.strokeStyle = 'rgba(60,40,20,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(l.x, l.y - l.r - 7);
  ctx.lineTo(l.x, l.y - l.r + 1);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(l.x, l.y, l.r * 0.82, l.r, 0, 0, Math.PI * 2);
  ctx.fillStyle = l.color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,10,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(l.x, l.y, l.r * 0.45, l.r, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#8a5a1e';
  ctx.fillRect(l.x - 4, l.y - l.r - 2, 8, 3);
  ctx.fillRect(l.x - 4, l.y + l.r - 1, 8, 3);
  ctx.restore();
}

function drawLanternStrings(ctx, scene) {
  // One soft cord per contiguous run is approximated by joining neighbours.
  ctx.save();
  ctx.strokeStyle = 'rgba(60,40,20,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  scene.lanterns.forEach((l, i) => {
    if (i === 0) ctx.moveTo(l.x, l.y - l.r - 7);
    else ctx.lineTo(l.x, l.y - l.r - 7);
  });
  ctx.stroke();
  ctx.restore();
  for (const l of scene.lanterns) drawLantern(ctx, l);
}

function drawBoat(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  // hull
  ctx.beginPath();
  ctx.moveTo(-30, 10);
  ctx.lineTo(30, 10);
  ctx.lineTo(20, 24);
  ctx.lineTo(-20, 24);
  ctx.closePath();
  ctx.fillStyle = b.hull;
  ctx.fill();
  // mast and sails
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(0, -34);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, -32);
  ctx.lineTo(2, 8);
  ctx.lineTo(24, 8);
  ctx.closePath();
  ctx.fillStyle = b.sail;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-2, -28);
  ctx.lineTo(-2, 8);
  ctx.lineTo(-20, 8);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

function drawLighthouse(ctx, x, baseY, topY, w) {
  const h = baseY - topY;
  ctx.save();
  // tapered tower with red/white bands
  const bands = 5;
  for (let i = 0; i < bands; i++) {
    const y0 = baseY - (h / bands) * (i + 1);
    const y1 = baseY - (h / bands) * i;
    const w0 = w * (1 - 0.22 * ((i + 1) / bands));
    const w1 = w * (1 - 0.22 * (i / bands));
    ctx.beginPath();
    ctx.moveTo(x - w1 / 2, y1);
    ctx.lineTo(x + w1 / 2, y1);
    ctx.lineTo(x + w0 / 2, y0);
    ctx.lineTo(x - w0 / 2, y0);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#f4f1de' : '#e84a4a';
    ctx.fill();
  }
  // gallery + lamp room + roof
  const gw = w * 0.78;
  ctx.fillStyle = '#33506b';
  ctx.fillRect(x - gw / 2 - 5, topY - 8, gw + 10, 8);
  ctx.fillStyle = '#ffe873';
  ctx.fillRect(x - gw / 2 + 4, topY - 26, gw - 8, 18);
  ctx.strokeStyle = '#33506b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x - gw / 2 + 4, topY - 26, gw - 8, 18);
  ctx.beginPath();
  ctx.moveTo(x - gw / 2 - 3, topY - 26);
  ctx.lineTo(x, topY - 44);
  ctx.lineTo(x + gw / 2 + 3, topY - 26);
  ctx.closePath();
  ctx.fillStyle = '#b83a2e';
  ctx.fill();
  ctx.restore();
}

function drawAwning(ctx, a) {
  ctx.save();
  const h = 34;
  const stripes = 7;
  const sw = a.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? a.c1 : a.c2;
    ctx.fillRect(a.x + i * sw, a.y, sw + 1, h);
  }
  // scalloped edge
  for (let i = 0; i < stripes; i++) {
    ctx.beginPath();
    ctx.arc(a.x + i * sw + sw / 2, a.y + h, sw / 2, 0, Math.PI);
    ctx.fillStyle = i % 2 === 0 ? a.c1 : a.c2;
    ctx.fill();
  }
  ctx.restore();
}

function drawSign(ctx, sign) {
  ctx.save();
  ctx.translate(sign.x, sign.y);
  rr(ctx, -sign.w / 2, -sign.h / 2, sign.w, sign.h, 8);
  ctx.fillStyle = sign.board;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = sign.ink;
  ctx.stroke();
  ctx.fillStyle = sign.ink;
  ctx.font = `900 ${Math.round(sign.h * 0.52)}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sign.text, 0, 2);
  ctx.restore();
}

function drawPriceBoard(ctx, price) {
  ctx.save();
  ctx.translate(price.x, price.y);
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(-3, 14, 6, 26);
  rr(ctx, -30, -20, 60, 38, 6);
  ctx.fillStyle = '#fffdf4';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#b83a2e';
  ctx.stroke();
  ctx.fillStyle = '#b83a2e';
  ctx.font = '900 27px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(price.val), 0, 0);
  ctx.restore();
}

function drawCrates(ctx, crates) {
  ctx.save();
  const spots = [
    [crates.x - 22, crates.y],
    [crates.x + 22, crates.y],
    [crates.x, crates.y - 34],
  ];
  for (let i = 0; i < Math.min(crates.n, spots.length); i++) {
    const [x, y] = spots[i];
    ctx.fillStyle = '#c98d4b';
    ctx.fillRect(x - 20, y - 16, 40, 32);
    ctx.strokeStyle = '#8a5a1e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 20, y - 16, 40, 32);
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 16);
    ctx.lineTo(x + 20, y + 16);
    ctx.moveTo(x + 20, y - 16);
    ctx.lineTo(x - 20, y + 16);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBarrels(ctx, barrels) {
  ctx.save();
  for (let i = 0; i < barrels.n; i++) {
    const x = barrels.x + (i - (barrels.n - 1) / 2) * 34;
    const y = barrels.y;
    ctx.beginPath();
    ctx.ellipse(x, y, 15, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#a86a33';
    ctx.fill();
    ctx.strokeStyle = '#6e4517';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 8);
    ctx.lineTo(x + 15, y - 8);
    ctx.moveTo(x - 15, y + 8);
    ctx.lineTo(x + 15, y + 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFlag(ctx, flag) {
  ctx.save();
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(flag.x, flag.y);
  ctx.lineTo(flag.x, flag.y + 58);
  ctx.stroke();
  if (flag.present) {
    ctx.beginPath();
    ctx.moveTo(flag.x, flag.y + 2);
    ctx.lineTo(flag.x + 40, flag.y + 11);
    ctx.lineTo(flag.x, flag.y + 20);
    ctx.closePath();
    ctx.fillStyle = flag.color;
    ctx.fill();
  }
  ctx.restore();
}

function drawBell(ctx, bell) {
  if (!bell.present) return;
  ctx.save();
  ctx.translate(bell.x, bell.y);
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(0, -10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-13, 12);
  ctx.quadraticCurveTo(-12, -8, 0, -10);
  ctx.quadraticCurveTo(12, -8, 13, 12);
  ctx.closePath();
  ctx.fillStyle = '#f2b33d';
  ctx.fill();
  ctx.strokeStyle = '#a8741a';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  circle(ctx, 0, 15, 4, '#a8741a');
  ctx.restore();
}

function drawPerson(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const h = p.h;
  // legs
  ctx.strokeStyle = '#33506b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, -h * 0.42);
  ctx.lineTo(-6, 0);
  ctx.moveTo(3, -h * 0.42);
  ctx.lineTo(6, 0);
  ctx.stroke();
  // body
  ctx.fillStyle = p.shirt;
  rr(ctx, -10, -h * 0.78, 20, h * 0.4, 6);
  ctx.fill();
  // head + hat
  circle(ctx, 0, -h * 0.88, 8.5, p.skin);
  ctx.fillStyle = p.hat;
  ctx.beginPath();
  ctx.arc(0, -h * 0.92, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-12, -h * 0.92 - 2, 24, 3.5);
  ctx.restore();
}

function drawWindow(ctx, win, w = 30, h = 36) {
  ctx.save();
  ctx.fillStyle = win.lit ? '#ffe873' : '#bfe3f5';
  ctx.fillRect(win.x - w / 2, win.y - h / 2, w, h);
  ctx.strokeStyle = '#5a3d1a';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(win.x - w / 2, win.y - h / 2, w, h);
  ctx.beginPath();
  ctx.moveTo(win.x, win.y - h / 2);
  ctx.lineTo(win.x, win.y + h / 2);
  ctx.moveTo(win.x - w / 2, win.y);
  ctx.lineTo(win.x + w / 2, win.y);
  ctx.stroke();
  ctx.restore();
}

function skyGradient(ctx, top, bottom, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, h);
}

function drawWaves(ctx, y0, y1, seedPhase) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let row = 0; row < 4; row++) {
    const y = y0 + ((y1 - y0) / 4) * row + 12;
    for (let i = 0; i < 6; i++) {
      const x = ((i * 103 + row * 47 + seedPhase * 31) % 580) + 10;
      ctx.beginPath();
      ctx.arc(x, y, 12, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Theme painters. Each paints the full 600x540 picture from the descriptor.
// ---------------------------------------------------------------------------

function paintHarbor(ctx, s) {
  skyGradient(ctx, '#5db9f5', '#cdefff', 310);
  drawSun(ctx, s.sun);
  for (const c of s.clouds) drawCloud(ctx, c);
  for (const g of s.gulls) drawGull(ctx, g);
  // distant headland
  ctx.fillStyle = '#8fd0a8';
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.quadraticCurveTo(140, 252, 300, 296);
  ctx.quadraticCurveTo(420, 268, 600, 300);
  ctx.lineTo(600, 310);
  ctx.lineTo(0, 310);
  ctx.fill();
  // sea
  const sea = ctx.createLinearGradient(0, 300, 0, 408);
  sea.addColorStop(0, '#3fb6c9');
  sea.addColorStop(1, '#2a8fb0');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 300, SCENE_W, 108);
  drawWaves(ctx, 306, 400, 1);
  for (const b of s.boats) drawBoat(ctx, b);
  // lighthouse + keeper cottage on the right
  ctx.fillStyle = '#f4f1de';
  ctx.fillRect(468, 352, 62, 54);
  ctx.beginPath();
  ctx.moveTo(462, 352);
  ctx.lineTo(499, 330);
  ctx.lineTo(536, 352);
  ctx.closePath();
  ctx.fillStyle = '#b83a2e';
  ctx.fill();
  drawWindow(ctx, s.window, 24, 28);
  drawLighthouse(ctx, 556, 408, 196, 52);
  // pier deck
  ctx.fillStyle = '#b07a3f';
  ctx.fillRect(0, 408, SCENE_W, 132);
  ctx.strokeStyle = 'rgba(90,55,20,0.45)';
  ctx.lineWidth = 2;
  for (let y = 424; y < 540; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(SCENE_W, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a1e';
  ctx.fillRect(0, 408, SCENE_W, 8);
  // stall A (fish stall)
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(30, 330, 8, 140);
  ctx.fillRect(198, 330, 8, 140);
  ctx.fillStyle = '#e8dcc3';
  ctx.fillRect(28, 432, 180, 34);
  ctx.fillStyle = '#5dd39e';
  for (let i = 0; i < 5; i++) circle(ctx, 52 + i * 34, 446, 9, i % 2 ? '#ffb340' : '#ff8c42');
  drawAwning(ctx, s.awningA);
  drawSign(ctx, s.sign);
  drawCrates(ctx, s.crates);
  drawPriceBoard(ctx, s.price);
  drawFlag(ctx, s.flag);
  // stall B
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(256, 346, 8, 124);
  ctx.fillRect(420, 346, 8, 124);
  ctx.fillStyle = '#e8dcc3';
  ctx.fillRect(254, 436, 172, 32);
  ctx.fillStyle = '#ff6b9d';
  for (let i = 0; i < 4; i++) circle(ctx, 282 + i * 40, 450, 10, i % 2 ? '#ff6b9d' : '#ffd93b');
  drawAwning(ctx, s.awningB);
  drawBell(ctx, s.bell);
  drawBarrels(ctx, s.barrels);
  // festival dressing
  drawLanternStrings(ctx, s);
  for (const p of s.people) drawPerson(ctx, p);
}

function paintMarket(ctx, s) {
  skyGradient(ctx, '#6fc3f7', '#d8f2ff', 170);
  drawSun(ctx, s.sun);
  for (const c of s.clouds) drawCloud(ctx, c);
  for (const g of s.gulls) drawGull(ctx, g);
  // shopfront row
  const shops = [
    { x: 8, w: 180, wall: '#ffd9a8', roof: '#b83a2e' },
    { x: 196, w: 208, wall: '#ffe9c9', roof: '#8a5a1e' },
    { x: 412, w: 180, wall: '#ffd0c2', roof: '#b83a2e' },
  ];
  for (const sh of shops) {
    ctx.fillStyle = sh.wall;
    ctx.fillRect(sh.x, 170, sh.w, 232);
    ctx.beginPath();
    ctx.moveTo(sh.x - 6, 170);
    ctx.lineTo(sh.x + sh.w / 2, 138);
    ctx.lineTo(sh.x + sh.w + 6, 170);
    ctx.closePath();
    ctx.fillStyle = sh.roof;
    ctx.fill();
  }
  // side shop windows and doors
  drawWindow(ctx, { x: 70, y: 250, lit: true }, 34, 42);
  drawWindow(ctx, { x: 138, y: 250, lit: false }, 34, 42);
  drawWindow(ctx, { x: 470, y: 250, lit: false }, 34, 42);
  drawWindow(ctx, { x: 538, y: 250, lit: true }, 34, 42);
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(84, 330, 36, 72);
  ctx.fillRect(488, 330, 36, 72);
  ctx.fillRect(282, 330, 36, 72);
  // middle shop: big sign + window slot
  drawSign(ctx, s.sign);
  drawWindow(ctx, s.window, 44, 48);
  drawFlag(ctx, s.flag);
  // awnings over the side shops
  drawAwning(ctx, s.awningA);
  drawAwning(ctx, s.awningB);
  // street
  ctx.fillStyle = '#cbb79a';
  ctx.fillRect(0, 402, SCENE_W, 138);
  ctx.strokeStyle = 'rgba(120,95,60,0.4)';
  ctx.lineWidth = 2;
  for (let y = 420; y < 540; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(SCENE_W, y);
    ctx.stroke();
  }
  // street stalls
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(52, 410, 8, 66);
  ctx.fillRect(150, 410, 8, 66);
  ctx.fillStyle = '#e8dcc3';
  ctx.fillRect(48, 438, 114, 26);
  for (let i = 0; i < 4; i++) circle(ctx, 68 + i * 28, 450, 8, i % 2 ? '#e84a4a' : '#f2a03d');
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(446, 410, 8, 66);
  ctx.fillRect(544, 410, 8, 66);
  ctx.fillStyle = '#e8dcc3';
  ctx.fillRect(442, 438, 114, 26);
  for (let i = 0; i < 4; i++) circle(ctx, 462 + i * 28, 450, 8, i % 2 ? '#5dd39e' : '#ffd93b');
  drawCrates(ctx, s.crates);
  drawPriceBoard(ctx, s.price);
  drawBell(ctx, s.bell);
  drawBarrels(ctx, s.barrels);
  drawLanternStrings(ctx, s);
  for (const p of s.people) drawPerson(ctx, p);
}

function paintLighthouse(ctx, s) {
  skyGradient(ctx, '#63bcf6', '#d2f0ff', 300);
  drawSun(ctx, s.sun);
  for (const c of s.clouds) drawCloud(ctx, c);
  for (const g of s.gulls) drawGull(ctx, g);
  // sea
  const sea = ctx.createLinearGradient(0, 300, 0, 475);
  sea.addColorStop(0, '#41b8cb');
  sea.addColorStop(1, '#2a8fb0');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 300, SCENE_W, 175);
  drawWaves(ctx, 310, 460, 3);
  for (const b of s.boats) drawBoat(ctx, b);
  // rocky point
  ctx.fillStyle = '#8d99a6';
  ctx.beginPath();
  ctx.moveTo(0, 540);
  ctx.lineTo(0, 420);
  ctx.quadraticCurveTo(90, 380, 180, 410);
  ctx.quadraticCurveTo(260, 400, 300, 440);
  ctx.lineTo(300, 540);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a7b4c0';
  circle(ctx, 60, 470, 26, '#a7b4c0');
  circle(ctx, 150, 490, 32, '#9fb0bd');
  circle(ctx, 240, 470, 22, '#a7b4c0');
  // the lighthouse itself
  drawLighthouse(ctx, 112, 408, 168, 84);
  // keeper cottage with porch awning, sign, window, flag
  ctx.fillStyle = '#f4f1de';
  ctx.fillRect(176, 336, 100, 66);
  ctx.beginPath();
  ctx.moveTo(168, 336);
  ctx.lineTo(226, 308);
  ctx.lineTo(284, 336);
  ctx.closePath();
  ctx.fillStyle = '#33506b';
  ctx.fill();
  drawSign(ctx, s.sign);
  drawWindow(ctx, s.window, 26, 30);
  drawAwning(ctx, s.awningA);
  drawFlag(ctx, s.flag);
  // dock
  ctx.fillStyle = '#b07a3f';
  ctx.fillRect(300, 472, 300, 68);
  ctx.strokeStyle = 'rgba(90,55,20,0.45)';
  ctx.lineWidth = 2;
  for (let x = 320; x < 600; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, 472);
    ctx.lineTo(x, 540);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(540, 420, 8, 60);
  drawAwning(ctx, s.awningB);
  drawBell(ctx, s.bell);
  drawCrates(ctx, s.crates);
  drawPriceBoard(ctx, s.price);
  drawBarrels(ctx, s.barrels);
  drawLanternStrings(ctx, s);
  for (const p of s.people) drawPerson(ctx, p);
}

const PAINTERS = { harbor: paintHarbor, market: paintMarket, lighthouse: paintLighthouse };

export function paintScene(ctx, scene) {
  PAINTERS[scene.theme](ctx, scene);
}
