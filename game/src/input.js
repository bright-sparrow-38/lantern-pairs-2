// Input and judging: turns taps into verdicts.
//
// A tap on either picture is mapped into scene coordinates and checked
// against the unfound differences. A hit flips the difference to found,
// banks combo-scaled points, bursts particles on both pictures and names
// the find in the narrative line. A miss docks five seconds, resets the
// combo and shakes the panels. Screenshot states drive the very same
// judgeTap() the mouse uses, so a captured frame is always a state real
// play can reach.

import { diffAt } from './differences.js';
import { pointsFor, MISTAKE_TIME_PENALTY } from './levels.js';
import { PANEL_L, PANEL_R, playButtons, menuCards, dailyCard, endButtons } from './render.js';
import { playFound, playWrong, playHint } from './audio.js';

const PARTICLE_COLORS = ['#ffb340', '#ffe873', '#ff8c42', '#ffffff', '#5dd39e'];

export function burstParticles(game, diff, now) {
  for (const panel of [PANEL_L, PANEL_R]) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 60 + Math.random() * 90;
      game.particles.push({
        x: panel.x + diff.x,
        y: panel.y + diff.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 30,
        r: 2.5 + Math.random() * 3,
        age: 0,
        life: 0.55 + Math.random() * 0.3,
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        born: now,
      });
    }
  }
}

// Judge one tap in scene coordinates. Returns 'found' | 'wrong' | 'ignored'.
export function judgeTap(game, sx, sy, now) {
  if (game.screen !== 'play') return 'ignored';
  const hit = diffAt(game.diffs, sx, sy);
  if (hit) {
    hit.found = true;
    hit.foundAt = now;
    game.foundCount += 1;
    game.combo += 1;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    const gain = pointsFor(game.combo - 1);
    game.score += gain;
    game.lastGain = gain;
    game.foundLabels.push(hit.label);
    if (game.hintDiff === hit) game.hintDiff = null;
    burstParticles(game, hit, now);
    playFound(game.combo);
    return 'found';
  }
  game.mistakes += 1;
  game.combo = 0;
  game.lastGain = 0;
  game.timeLeft = Math.max(0, game.timeLeft - MISTAKE_TIME_PENALTY);
  game.shake = 1;
  playWrong();
  return 'wrong';
}

// Spend one hint: pulse a magnifier ring around a random unfound
// difference (big ones first, so the hint always teaches something).
export function useHint(game, now) {
  if (game.screen !== 'play' || game.hintsLeft <= 0) return false;
  const open = game.diffs.filter((d) => !d.found);
  if (open.length === 0) return false;
  const order = { big: 0, medium: 1, subtle: 2 };
  open.sort((a, b) => order[a.tier] - order[b.tier]);
  game.hintDiff = open[0];
  game.hintUntil = now + 1.6;
  game.hintsLeft -= 1;
  playHint();
  return true;
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function panelSceneCoords(x, y) {
  for (const panel of [PANEL_L, PANEL_R]) {
    if (inRect(x, y, panel)) return { sx: x - panel.x, sy: y - panel.y };
  }
  return null;
}

// Route a canvas click by screen. Returns an action string for main.js to
// act on (start a level, go to menu...), or null when handled internally.
export function handleClick(game, ui, x, y, now) {
  if (game.screen === 'menu') {
    for (const card of menuCards()) {
      if (inRect(x, y, card)) return { type: 'start-level', level: card.level };
    }
    if (inRect(x, y, dailyCard())) return { type: 'start-daily' };
    return null;
  }
  if (game.screen === 'play') {
    for (const b of playButtons()) {
      if (!inRect(x, y, b)) continue;
      if (b.id === 'hint') { useHint(game, now); return null; }
      if (b.id === 'menu') return { type: 'menu' };
      if (b.id === 'restart') return { type: 'restart' };
      if (b.id === 'mute') return { type: 'toggle-mute' };
    }
    const coords = panelSceneCoords(x, y);
    if (coords) judgeTap(game, coords.sx, coords.sy, now);
    return null;
  }
  if (game.screen === 'clear' || game.screen === 'fail') {
    for (const b of endButtons(game.screen)) {
      if (!inRect(x, y, b)) continue;
      if (b.id === 'next') return { type: 'next-level' };
      if (b.id === 'replay' || b.id === 'retry') return { type: 'restart' };
      if (b.id === 'menu') return { type: 'menu' };
    }
  }
  return null;
}
