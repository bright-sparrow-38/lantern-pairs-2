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
// Fixed festival dressing (R1 iteration: scene richness).
//
// These props are painted from constant coordinates, never from descriptor
// slots, so the original and the twin receive byte-identical dressing and
// the only on-screen differences remain the injected ones. Every prop is
// placed clear of the difference anchors (sign, price board, flag, sail,
// lanterns, window, bell, crates, barrels, awning, hat, gull, cloud spot)
// or painted underneath them, so no hidden change loses readability.
// ---------------------------------------------------------------------------

const BUNTING_COLORS = ['#ff5d5d', '#ffb340', '#ffd93b', '#5dd39e', '#4db2ff', '#ff7ad9'];

function drawBunting(ctx, x0, y0, x1, y1, sag, count) {
  ctx.save();
  ctx.strokeStyle = 'rgba(60,40,20,0.55)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag * 2, x1, y1);
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = x0 + (x1 - x0) * t;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag * 2) + t * t * y1;
    ctx.beginPath();
    ctx.moveTo(x - 9, y);
    ctx.lineTo(x + 9, y);
    ctx.lineTo(x, y + 15);
    ctx.closePath();
    ctx.fillStyle = BUNTING_COLORS[i % BUNTING_COLORS.length];
    ctx.fill();
  }
  ctx.restore();
}

function drawFruitPile(ctx, x, y, colors) {
  const rows = [[-16, 0], [0, 0], [16, 0], [-8, -11], [8, -11], [0, -21]];
  rows.forEach(([dx, dy], i) => circle(ctx, x + dx, y + dy, 8, colors[i % colors.length]));
}

function drawFishPile(ctx, x, y) {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const fx = x + (i - 1) * 22;
    const fy = y - (i % 2) * 7;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 13, 5.5, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? '#9fd8ef' : '#c7ecf7';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx + 11, fy);
    ctx.lineTo(fx + 19, fy - 5);
    ctx.lineTo(fx + 19, fy + 5);
    ctx.closePath();
    ctx.fillStyle = '#5db9f5';
    ctx.fill();
    circle(ctx, fx - 7, fy - 1, 1.8, '#33506b');
  }
  ctx.restore();
}

function drawBasket(ctx, x, y, goods) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 19, y - 8);
  ctx.lineTo(x + 19, y - 8);
  ctx.lineTo(x + 14, y + 12);
  ctx.lineTo(x - 14, y + 12);
  ctx.closePath();
  ctx.fillStyle = '#c98d4b';
  ctx.fill();
  ctx.strokeStyle = '#8a5a1e';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 17, y + 2);
  ctx.lineTo(x + 17, y + 2);
  ctx.stroke();
  goods.forEach((c, i) => circle(ctx, x - 11 + i * 11, y - 11, 6.5, c));
  ctx.restore();
}

function drawLampPost(ctx, x, baseY, h) {
  ctx.save();
  ctx.strokeStyle = '#33506b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x, baseY - h);
  ctx.stroke();
  ctx.fillStyle = '#33506b';
  ctx.fillRect(x - 8, baseY - 4, 16, 5);
  circle(ctx, x, baseY - h - 8, 13, 'rgba(255,233,115,0.35)');
  circle(ctx, x, baseY - h - 8, 8, '#ffe873');
  ctx.beginPath();
  ctx.moveTo(x - 11, baseY - h - 12);
  ctx.lineTo(x, baseY - h - 22);
  ctx.lineTo(x + 11, baseY - h - 12);
  ctx.closePath();
  ctx.fillStyle = '#b83a2e';
  ctx.fill();
  ctx.restore();
}

function drawPottedPlant(ctx, x, y) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 6);
  ctx.lineTo(x + 11, y - 6);
  ctx.lineTo(x + 8, y + 12);
  ctx.lineTo(x - 8, y + 12);
  ctx.closePath();
  ctx.fillStyle = '#d96f3f';
  ctx.fill();
  ctx.fillStyle = '#b83a2e';
  ctx.fillRect(x - 12, y - 10, 24, 5);
  circle(ctx, x - 8, y - 16, 8, '#2f9e6e');
  circle(ctx, x + 8, y - 16, 8, '#35b57c');
  circle(ctx, x, y - 23, 9, '#2f9e6e');
  circle(ctx, x - 5, y - 19, 3, '#ff6b9d');
  circle(ctx, x + 6, y - 24, 3, '#ffd93b');
  ctx.restore();
}

function drawRopeCoil(ctx, x, y) {
  ctx.save();
  ctx.strokeStyle = '#c9a35f';
  ctx.lineWidth = 3.5;
  for (const r of [13, 9, 5]) {
    ctx.beginPath();
    ctx.ellipse(x, y, r + 4, r * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBollard(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = '#33506b';
  rr(ctx, x - 6, y - 18, 12, 20, 4);
  ctx.fill();
  ctx.fillStyle = '#f4f1de';
  ctx.fillRect(x - 6, y - 14, 12, 4);
  ctx.restore();
}

function drawMiniCrate(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = '#c98d4b';
  ctx.fillRect(x - 16, y - 13, 32, 26);
  ctx.strokeStyle = '#8a5a1e';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x - 16, y - 13, 32, 26);
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 13);
  ctx.lineTo(x + 16, y + 13);
  ctx.moveTo(x + 16, y - 13);
  ctx.lineTo(x - 16, y + 13);
  ctx.stroke();
  ctx.restore();
}

function drawSmallBoat(ctx, x, y, s, hull, sail) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.translate(-x, -y);
  drawBoat(ctx, { x, y, hull, sail });
  ctx.restore();
}

function drawBuoy(ctx, x, y) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 8);
  ctx.lineTo(x + 10, y + 8);
  ctx.lineTo(x + 6, y - 6);
  ctx.lineTo(x - 6, y - 6);
  ctx.closePath();
  ctx.fillStyle = '#e84a4a';
  ctx.fill();
  ctx.fillStyle = '#f4f1de';
  ctx.fillRect(x - 8, y, 16, 4);
  circle(ctx, x, y - 11, 4.5, '#ffd93b');
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y + 10, 16, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
}

function drawTree(ctx, x, y, s) {
  ctx.save();
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(x - 2.5 * s, y - 12 * s, 5 * s, 12 * s);
  circle(ctx, x, y - 20 * s, 11 * s, '#2f9e6e');
  circle(ctx, x - 9 * s, y - 14 * s, 8 * s, '#35b57c');
  circle(ctx, x + 9 * s, y - 14 * s, 8 * s, '#2f9e6e');
  ctx.restore();
}

function drawRock(ctx, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#9fb0bd';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.28, r * 0.42, r * 0.26, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = '#c3d0da';
  ctx.fill();
  ctx.restore();
}

function drawFoam(ctx, x, y, w) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, w, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + 7, w * 0.62, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();
}

function drawGrassTuft(ctx, x, y) {
  ctx.save();
  ctx.strokeStyle = '#2f9e6e';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const dx of [-7, -2, 3, 8]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y);
    ctx.quadraticCurveTo(x + dx * 1.5, y - 9, x + dx * 1.9, y - 15);
    ctx.stroke();
  }
  circle(ctx, x - 3, y - 13, 2.8, '#ff6b9d');
  circle(ctx, x + 6, y - 16, 2.8, '#ffd93b');
  ctx.restore();
}

function drawFlowerBox(ctx, x, y, w) {
  ctx.save();
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(x - w / 2, y, w, 9);
  const cols = ['#ff6b9d', '#ffd93b', '#ff5d5d', '#ff7ad9'];
  for (let i = 0; i < 5; i++) {
    circle(ctx, x - w / 2 + 6 + i * ((w - 12) / 4), y - 3, 4.5, cols[i % cols.length]);
    circle(ctx, x - w / 2 + 9 + i * ((w - 12) / 4), y + 1, 3.5, '#2f9e6e');
  }
  ctx.restore();
}

function drawRoundSign(ctx, x, y, r, fill) {
  ctx.save();
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - r - 12);
  ctx.lineTo(x, y - r);
  ctx.stroke();
  circle(ctx, x, y, r, fill);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff7e0';
  ctx.beginPath();
  ctx.arc(x, y, r - 4, 0, Math.PI * 2);
  ctx.stroke();
  circle(ctx, x, y, 4, '#fff7e0');
  ctx.restore();
}

function drawTowerWindow(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = '#33506b';
  rr(ctx, x - 7, y - 10, 14, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#ffe873';
  rr(ctx, x - 4, y - 7, 8, 14, 4);
  ctx.fill();
  ctx.restore();
}

function drawMarketCart(ctx, x, y) {
  ctx.save();
  // canopy
  ctx.beginPath();
  ctx.moveTo(x - 66, y - 38);
  ctx.quadraticCurveTo(x, y - 62, x + 66, y - 38);
  ctx.lineTo(x + 58, y - 30);
  ctx.quadraticCurveTo(x, y - 50, x - 58, y - 30);
  ctx.closePath();
  ctx.fillStyle = '#4db2ff';
  ctx.fill();
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 56, y - 32);
  ctx.lineTo(x - 56, y + 14);
  ctx.moveTo(x + 56, y - 32);
  ctx.lineTo(x + 56, y + 14);
  ctx.stroke();
  // cart bed with goods
  ctx.fillStyle = '#a86a33';
  ctx.fillRect(x - 64, y - 6, 128, 22);
  ctx.strokeStyle = '#6e4517';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 64, y - 6, 128, 22);
  drawFruitPile(ctx, x - 38, y - 10, ['#e84a4a', '#f2a03d', '#ffd93b']);
  drawFruitPile(ctx, x + 2, y - 10, ['#5dd39e', '#2f9e6e', '#ffd93b']);
  drawFruitPile(ctx, x + 40, y - 10, ['#ff6b9d', '#ff7ad9', '#e84a4a']);
  // wheels + handles
  for (const dx of [-40, 40]) {
    circle(ctx, x + dx, y + 24, 11, '#33506b');
    circle(ctx, x + dx, y + 24, 4.5, '#f4f1de');
  }
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 64, y + 8);
  ctx.lineTo(x - 82, y + 2);
  ctx.moveTo(x + 64, y + 8);
  ctx.lineTo(x + 82, y + 2);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Theme painters. Each paints the full 600x540 picture from the descriptor.
// ---------------------------------------------------------------------------

function paintHarbor(ctx, s) {
  skyGradient(ctx, '#5db9f5', '#cdefff', 310);
  // fixed sky dressing: bunting, extra clouds and gulls fill the upper sky
  drawBunting(ctx, 0, 16, 300, 8, 18, 9);
  drawBunting(ctx, 300, 8, 600, 22, 18, 9);
  drawBunting(ctx, 0, 150, 180, 132, 16, 6);
  drawBunting(ctx, 430, 172, 600, 150, 14, 6);
  drawCloud(ctx, { x: 140, y: 192, s: 1.1 });
  drawCloud(ctx, { x: 335, y: 182, s: 0.9 });
  drawCloud(ctx, { x: 455, y: 208, s: 0.85 });
  drawGull(ctx, { x: 185, y: 152, s: 1.0, flip: false });
  drawGull(ctx, { x: 415, y: 168, s: 0.9, flip: true });
  drawGull(ctx, { x: 70, y: 215, s: 0.85, flip: false });
  drawGull(ctx, { x: 505, y: 222, s: 0.8, flip: true });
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
  // headland dressing: trees and a tiny shore house
  drawTree(ctx, 285, 294, 0.9);
  drawTree(ctx, 350, 286, 1.0);
  drawTree(ctx, 425, 292, 0.85);
  ctx.fillStyle = '#fff7e0';
  ctx.fillRect(366, 284, 20, 13);
  ctx.beginPath();
  ctx.moveTo(363, 284);
  ctx.lineTo(376, 275);
  ctx.lineTo(389, 284);
  ctx.closePath();
  ctx.fillStyle = '#b83a2e';
  ctx.fill();
  // sea
  const sea = ctx.createLinearGradient(0, 300, 0, 408);
  sea.addColorStop(0, '#3fb6c9');
  sea.addColorStop(1, '#2a8fb0');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 300, SCENE_W, 108);
  drawWaves(ctx, 306, 400, 1);
  // distant traffic and harbour marks between the two slot boats
  drawSmallBoat(ctx, 345, 350, 0.55, '#2f9e6e', '#ffffff');
  drawSmallBoat(ctx, 78, 354, 0.5, '#f2a03d', '#fff3e0');
  drawBuoy(ctx, 405, 398);
  drawFoam(ctx, 150, 396, 18);
  drawFoam(ctx, 520, 322, 15);
  drawFoam(ctx, 60, 392, 14);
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
  drawTowerWindow(ctx, 556, 302);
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
  // pier foreground dressing, painted under the stalls and slot props
  drawBollard(ctx, 228, 424);
  drawBollard(ctx, 442, 424);
  drawBollard(ctx, 582, 424);
  drawLampPost(ctx, 540, 506, 108);
  drawPottedPlant(ctx, 452, 406);
  drawBasket(ctx, 518, 514, ['#9fd8ef', '#c7ecf7', '#5db9f5']);
  drawBasket(ctx, 570, 524, ['#f2a03d', '#ffb340', '#e84a4a']);
  drawRopeCoil(ctx, 255, 531);
  drawRopeCoil(ctx, 475, 533);
  drawMiniCrate(ctx, 222, 520);
  drawBunting(ctx, 208, 342, 252, 358, 8, 3);
  // stall A (fish stall)
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(30, 330, 8, 140);
  ctx.fillRect(198, 330, 8, 140);
  ctx.fillStyle = '#e8dcc3';
  ctx.fillRect(28, 432, 180, 34);
  ctx.fillStyle = '#5dd39e';
  for (let i = 0; i < 5; i++) circle(ctx, 52 + i * 34, 446, 9, i % 2 ? '#ffb340' : '#ff8c42');
  drawFishPile(ctx, 62, 431);
  drawFishPile(ctx, 108, 431);
  drawFruitPile(ctx, 145, 433, ['#f2a03d', '#ffb340', '#ff8c42']);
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
  drawFruitPile(ctx, 300, 435, ['#ffd93b', '#f2a03d', '#ff8c42']);
  drawFruitPile(ctx, 352, 435, ['#ff6b9d', '#ff7ad9', '#e84a4a']);
  drawFruitPile(ctx, 402, 435, ['#5dd39e', '#2f9e6e', '#ffd93b']);
  drawAwning(ctx, s.awningB);
  drawBell(ctx, s.bell);
  drawBarrels(ctx, s.barrels);
  // festival dressing
  drawLanternStrings(ctx, s);
  for (const p of s.people) drawPerson(ctx, p);
}

function paintMarket(ctx, s) {
  skyGradient(ctx, '#6fc3f7', '#d8f2ff', 170);
  // fixed sky dressing above the rooftops
  drawBunting(ctx, 0, 14, 300, 6, 14, 9);
  drawBunting(ctx, 300, 6, 600, 14, 14, 9);
  drawCloud(ctx, { x: 430, y: 64, s: 1.0 });
  drawCloud(ctx, { x: 545, y: 116, s: 0.85 });
  drawGull(ctx, { x: 205, y: 42, s: 0.9, flip: false });
  drawGull(ctx, { x: 475, y: 38, s: 0.85, flip: true });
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
  // shopfront dressing: flower boxes, hanging round signs, door wreaths
  drawFlowerBox(ctx, 70, 275, 42);
  drawFlowerBox(ctx, 138, 275, 42);
  drawFlowerBox(ctx, 470, 275, 42);
  drawFlowerBox(ctx, 538, 275, 42);
  drawRoundSign(ctx, 104, 204, 15, '#2f9e6e');
  drawRoundSign(ctx, 504, 204, 15, '#e84a4a');
  for (const [wx, wy] of [[102, 352], [506, 352], [300, 352]]) {
    ctx.save();
    ctx.strokeStyle = '#2f9e6e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(wx, wy, 9, 0, Math.PI * 2);
    ctx.stroke();
    circle(ctx, wx - 6, wy - 6, 2.6, '#e84a4a');
    circle(ctx, wx + 7, wy - 3, 2.6, '#ffd93b');
    circle(ctx, wx + 1, wy + 8, 2.6, '#ff6b9d');
    ctx.restore();
  }
  for (const lx of [76, 128, 480, 532, 274, 326]) {
    circle(ctx, lx, 350, 6, '#ffb340');
    circle(ctx, lx, 350, 3, '#ffe873');
  }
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
  // street foreground dressing: centre cart, rug, garland and pots
  drawBunting(ctx, 185, 390, 405, 390, 12, 7);
  ctx.save();
  const rugCols = ['#e84a4a', '#ffb340', '#5dd39e', '#4db2ff'];
  rugCols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(215 + i * 43, 508, 43, 24);
  });
  ctx.strokeStyle = 'rgba(90,55,20,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(215, 508, 172, 24);
  ctx.restore();
  drawMarketCart(ctx, 300, 472);
  drawPottedPlant(ctx, 178, 504);
  drawPottedPlant(ctx, 424, 504);
  drawPottedPlant(ctx, 28, 520);
  drawPottedPlant(ctx, 572, 526);
  drawMiniCrate(ctx, 400, 526);
  drawRopeCoil(ctx, 202, 533);
  drawBasket(ctx, 520, 532, ['#e84a4a', '#f2a03d', '#ffd93b']);
  // street stalls
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(52, 410, 8, 66);
  ctx.fillRect(150, 410, 8, 66);
  ctx.fillStyle = '#e8dcc3';
  ctx.fillRect(48, 438, 114, 26);
  for (let i = 0; i < 4; i++) circle(ctx, 68 + i * 28, 450, 8, i % 2 ? '#e84a4a' : '#f2a03d');
  drawFruitPile(ctx, 76, 436, ['#e84a4a', '#ff5d5d', '#f2a03d']);
  drawFruitPile(ctx, 126, 436, ['#f2a03d', '#ffb340', '#ffd93b']);
  drawBunting(ctx, 54, 416, 156, 416, 8, 5);
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(446, 410, 8, 66);
  ctx.fillRect(544, 410, 8, 66);
  ctx.fillStyle = '#e8dcc3';
  ctx.fillRect(442, 438, 114, 26);
  for (let i = 0; i < 4; i++) circle(ctx, 462 + i * 28, 450, 8, i % 2 ? '#5dd39e' : '#ffd93b');
  drawFruitPile(ctx, 472, 436, ['#5dd39e', '#2f9e6e', '#ffd93b']);
  drawFruitPile(ctx, 522, 436, ['#ffd93b', '#ffb340', '#ff6b9d']);
  drawBunting(ctx, 458, 418, 552, 418, 8, 5);
  drawCrates(ctx, s.crates);
  drawPriceBoard(ctx, s.price);
  drawBell(ctx, s.bell);
  drawBarrels(ctx, s.barrels);
  drawLanternStrings(ctx, s);
  for (const p of s.people) drawPerson(ctx, p);
}

function paintLighthouse(ctx, s) {
  skyGradient(ctx, '#63bcf6', '#d2f0ff', 300);
  // fixed sky dressing over the point
  drawBunting(ctx, 0, 14, 300, 6, 14, 9);
  drawBunting(ctx, 300, 6, 600, 14, 14, 9);
  drawCloud(ctx, { x: 255, y: 48, s: 0.8 });
  drawCloud(ctx, { x: 355, y: 74, s: 1.0 });
  drawCloud(ctx, { x: 505, y: 146, s: 0.9 });
  drawGull(ctx, { x: 425, y: 92, s: 0.9, flip: false });
  drawGull(ctx, { x: 545, y: 62, s: 0.85, flip: true });
  drawGull(ctx, { x: 335, y: 176, s: 0.8, flip: false });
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
  drawSmallBoat(ctx, 348, 334, 0.5, '#e84a4a', '#ffe9a8');
  drawBuoy(ctx, 492, 450);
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
  // shore dressing: foam at the waterline, foreground rocks, grass, path
  drawFoam(ctx, 55, 428, 20);
  drawFoam(ctx, 150, 442, 18);
  drawFoam(ctx, 238, 434, 16);
  drawRock(ctx, 28, 514, 30);
  drawRock(ctx, 95, 530, 24);
  drawRock(ctx, 262, 520, 26);
  drawGrassTuft(ctx, 55, 460);
  drawGrassTuft(ctx, 170, 450);
  drawGrassTuft(ctx, 255, 460);
  drawGrassTuft(ctx, 120, 472);
  ctx.save();
  ctx.fillStyle = '#c3d0da';
  for (const [px, py] of [[235, 424], [255, 449], [275, 471]]) {
    ctx.beginPath();
    ctx.ellipse(px, py, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // the lighthouse itself
  drawLighthouse(ctx, 112, 408, 168, 84);
  drawTowerWindow(ctx, 112, 262);
  drawTowerWindow(ctx, 112, 332);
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
  drawPottedPlant(ctx, 186, 408);
  drawPottedPlant(ctx, 268, 408);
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
  // dock dressing under the slot props
  drawBunting(ctx, 305, 424, 458, 424, 10, 6);
  drawBollard(ctx, 455, 484);
  drawBollard(ctx, 588, 484);
  drawLampPost(ctx, 592, 518, 104);
  drawBasket(ctx, 558, 524, ['#ff6b9d', '#ffd93b', '#f2a03d']);
  drawRopeCoil(ctx, 330, 527);
  drawMiniCrate(ctx, 406, 526);
  drawFoam(ctx, 420, 464, 16);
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
