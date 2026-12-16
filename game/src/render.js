// Rendering for Lantern Pairs: the two-picture playfield, the HUD with its
// big remaining counter, found-rings with check badges, the level menu and
// the clear / time-up cards. Everything is drawn on one 1280x800 canvas;
// layout constants live here so input handling and screenshot states share
// exactly the same geometry.

import { paintScene, SCENE_W, SCENE_H } from './scenes.js';
import { LEVELS, THEMES } from './levels.js';
import { isUnlocked, totalStars } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const PANEL_L = { x: 24, y: 122, w: SCENE_W, h: SCENE_H };
export const PANEL_R = { x: 656, y: 122, w: SCENE_W, h: SCENE_H };

const INK = '#f4f7fb';
const GOLD = '#ffb340';
const GOLD_DEEP = '#e08a1e';
const NAVY = '#14304a';
const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 700, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawBackdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#1b3a5c');
  g.addColorStop(1, '#0e2238');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// ---------------------------------------------------------------------------
// Playfield pieces
// ---------------------------------------------------------------------------

function drawPanel(ctx, panel, scene, tag) {
  ctx.save();
  // frame
  rr(ctx, panel.x - 5, panel.y - 5, panel.w + 10, panel.h + 10, 16);
  ctx.fillStyle = '#f7fbff';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = GOLD_DEEP;
  ctx.stroke();
  // scene, clipped to the panel
  ctx.save();
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.clip();
  ctx.translate(panel.x, panel.y);
  paintScene(ctx, scene);
  ctx.restore();
  // corner tag
  ctx.save();
  rr(ctx, panel.x + 12, panel.y + 12, ctx.measureText(tag).width + 92, 28, 14);
  ctx.fillStyle = 'rgba(20,48,74,0.82)';
  ctx.fill();
  text(ctx, tag, panel.x + 24, panel.y + 27, 16, '#ffe9b8', 800);
  ctx.restore();
  ctx.restore();
}

// A found difference: thick gold ring plus a check badge at its shoulder,
// mirrored on both pictures. `age` drives a short pop-in.
function drawFoundMark(ctx, panel, diff, age) {
  const pop = age < 0.25 ? 0.6 + (age / 0.25) * 0.4 : 1;
  const r = Math.max(26, diff.r * 0.78) * pop;
  const x = panel.x + diff.x;
  const y = panel.y + diff.y;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 5.5;
  ctx.stroke();
  // check badge
  const bx = x + r * 0.74;
  const by = y - r * 0.74;
  ctx.beginPath();
  ctx.arc(bx, by, 13, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#fff7e0';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 6, by + 0.5);
  ctx.lineTo(bx - 1.5, by + 5);
  ctx.lineTo(bx + 6.5, by - 5);
  ctx.strokeStyle = '#5a3405';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

// The hint: a pulsing magnifier ring around one unfound difference.
function drawHintMark(ctx, panel, diff, now) {
  const x = panel.x + diff.x;
  const y = panel.y + diff.y;
  const pulse = 1 + Math.sin(now * 6) * 0.12;
  const r = Math.max(30, diff.r * 0.9) * pulse;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#4db2ff';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  // magnifier handle
  ctx.beginPath();
  ctx.moveTo(x + r * 0.72, y + r * 0.72);
  ctx.lineTo(x + r * 0.72 + 20, y + r * 0.72 + 20);
  ctx.strokeStyle = '#4db2ff';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx, game) {
  ctx.save();
  rr(ctx, 16, 12, VIEW_W - 32, 96, 16);
  ctx.fillStyle = 'rgba(10,28,48,0.92)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,179,64,0.55)';
  ctx.stroke();

  // left: title + level
  text(ctx, 'LANTERN PAIRS', 40, 40, 21, GOLD, 900);
  const levelLabel = game.daily ? 'DAILY SCENE' : `LEVEL ${game.level}`;
  text(ctx, `${levelLabel} · ${game.themeName}`, 40, 76, 27, INK, 800);

  // centre: the remaining count is the hero number
  const left = game.diffs.length - game.foundCount;
  rr(ctx, VIEW_W / 2 - 130, 24, 260, 56, 28);
  ctx.fillStyle = GOLD;
  ctx.fill();
  text(ctx, `${left} LEFT`, VIEW_W / 2, 53, 40, '#4a2c04', 900, 'center');
  text(ctx, `${game.foundCount} / ${game.diffs.length} FOUND`, VIEW_W / 2, 95, 16, '#cfe3f5', 800, 'center');
  // progress dots, under the level label
  const dotY = 98;
  const total = game.diffs.length;
  const startX = 48;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(startX + i * 19, dotY, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < game.foundCount ? GOLD : 'rgba(255,255,255,0.28)';
    ctx.fill();
  }

  // right: timer bar + score/combo
  const barX = VIEW_W - 330;
  const barW = 200;
  const ratio = game.timeTotal > 0 ? Math.max(0, game.timeLeft / game.timeTotal) : 0;
  rr(ctx, barX, 30, barW, 18, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  rr(ctx, barX, 30, Math.max(10, barW * ratio), 18, 9);
  ctx.fillStyle = game.timeLeft <= 10 ? '#ff5d5d' : '#5dd39e';
  ctx.fill();
  text(ctx, formatTime(game.timeLeft), barX + barW + 16, 40, 30, game.timeLeft <= 10 ? '#ff8a8a' : INK, 900);
  text(ctx, `SCORE ${game.score}`, barX, 74, 21, '#ffe9b8', 800);
  text(ctx, `COMBO ×${game.combo}`, barX + 150, 74, 21, game.combo >= 2 ? GOLD : '#cfe3f5', 800);
  ctx.restore();
}

function drawNarrative(ctx, game) {
  ctx.save();
  rr(ctx, 16, 676, VIEW_W - 32, 46, 12);
  ctx.fillStyle = 'rgba(10,28,48,0.92)';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(255,179,64,0.4)';
  ctx.stroke();
  let line;
  if (game.foundLabels.length > 0) {
    line = `Found: ${game.foundLabels.join('  ·  ')}`;
    if (game.lastGain > 0) line += `    +${game.lastGain}`;
  } else {
    line = 'Tap a spot that differs between the two pictures. Wrong tap: −5 seconds.';
  }
  // Shrink to fit: a late level can name ten finds, and the line must stay
  // inside its bar instead of running off the right edge.
  let size = 23;
  ctx.font = `700 ${size}px ${FONT}`;
  const maxW = VIEW_W - 72;
  const w = ctx.measureText(line).width;
  if (w > maxW) size = Math.max(13, Math.floor((size * maxW) / w));
  text(ctx, line, 36, 700, size, '#ffe9b8', 700);
  ctx.restore();
}

export function playButtons() {
  return [
    { id: 'hint', label: 'HINT', x: 24, y: 734, w: 170, h: 50 },
    { id: 'menu', label: 'MENU', x: 210, y: 734, w: 140, h: 50 },
    { id: 'restart', label: 'RESTART', x: 366, y: 734, w: 170, h: 50 },
    { id: 'mute', label: 'SOUND', x: 552, y: 734, w: 150, h: 50 },
  ];
}

function drawButton(ctx, b, opts = {}) {
  ctx.save();
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = opts.primary ? GOLD : 'rgba(255,255,255,0.1)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = opts.primary ? GOLD_DEEP : 'rgba(255,255,255,0.35)';
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 21, opts.primary ? '#4a2c04' : INK, 900, 'center');
  if (opts.badge !== undefined) {
    ctx.beginPath();
    ctx.arc(b.x + b.w - 6, b.y + 4, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#ff5d5d';
    ctx.fill();
    text(ctx, String(opts.badge), b.x + b.w - 6, b.y + 5, 17, '#ffffff', 900, 'center');
  }
  ctx.restore();
}

function drawBottomBar(ctx, game) {
  for (const b of playButtons()) {
    if (b.id === 'hint') drawButton(ctx, b, { primary: game.hintsLeft > 0, badge: game.hintsLeft });
    else if (b.id === 'mute') drawButton(ctx, { ...b, label: game.muted ? 'MUTED' : 'SOUND ON' });
    else drawButton(ctx, b);
  }
  text(ctx, `Mistakes: ${game.mistakes}`, VIEW_W - 40, 760, 21, '#cfe3f5', 700, 'right');
  text(ctx, 'H hint · M mute · Esc menu', VIEW_W - 40, 786, 15, 'rgba(207,227,245,0.65)', 600, 'right');
}

function drawNotEqualBadge(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, PANEL_L.y + PANEL_L.h / 2, 32, 0, Math.PI * 2);
  ctx.fillStyle = NAVY;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  text(ctx, '≠', VIEW_W / 2, PANEL_L.y + PANEL_L.h / 2 + 2, 36, '#ffffff', 900, 'center');
  ctx.restore();
}

export function drawPlay(ctx, game, now) {
  drawBackdrop(ctx);
  drawHud(ctx, game);
  const shake = game.shake > 0 ? Math.sin(now * 60) * 5 * game.shake : 0;
  ctx.save();
  ctx.translate(shake, 0);
  drawPanel(ctx, PANEL_L, game.original, 'ORIGINAL');
  drawPanel(ctx, PANEL_R, game.twin, 'FIND THE CHANGES');
  for (const d of game.diffs) {
    if (!d.found) continue;
    const age = now - d.foundAt;
    drawFoundMark(ctx, PANEL_L, d, age);
    drawFoundMark(ctx, PANEL_R, d, age);
  }
  if (game.hintDiff && now < game.hintUntil) {
    drawHintMark(ctx, PANEL_L, game.hintDiff, now);
    drawHintMark(ctx, PANEL_R, game.hintDiff, now);
  }
  if (game.revealAll) {
    for (const d of game.diffs) {
      if (d.found) continue;
      for (const panel of [PANEL_L, PANEL_R]) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(panel.x + d.x, panel.y + d.y, Math.max(24, d.r * 0.72), 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,93,93,0.9)';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  drawParticles(ctx, game.particles);
  ctx.restore();
  drawNotEqualBadge(ctx);
  drawNarrative(ctx, game);
  drawBottomBar(ctx, game);
}

// ---------------------------------------------------------------------------
// Menu
// ---------------------------------------------------------------------------

export function menuCards() {
  const cards = [];
  const cols = 4;
  const w = 272;
  const h = 128;
  const gap = 20;
  const x0 = (VIEW_W - (cols * w + (cols - 1) * gap)) / 2;
  const y0 = 252;
  LEVELS.forEach((lv, i) => {
    cards.push({
      id: `level-${lv.n}`,
      level: lv.n,
      x: x0 + (i % cols) * (w + gap),
      y: y0 + Math.floor(i / cols) * (h + gap),
      w,
      h,
    });
  });
  return cards;
}

export function dailyCard() {
  return { id: 'daily', x: (VIEW_W - 560) / 2, y: 700, w: 560, h: 62 };
}

function drawStars(ctx, cx, cy, stars, size = 13) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2.3);
    ctx.save();
    ctx.translate(x, cy);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? size : size * 0.45;
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < stars ? GOLD : 'rgba(255,255,255,0.22)';
    ctx.fill();
    ctx.restore();
  }
}

export function drawMenu(ctx, ui) {
  // a dimmed harbor scene behind the menu keeps the title shot rich
  ctx.save();
  ctx.translate(-40, -60);
  ctx.scale(2.2, 2.2);
  paintScene(ctx, ui.menuScene);
  ctx.restore();
  ctx.fillStyle = 'rgba(10,26,44,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  text(ctx, '🏮  LANTERN PAIRS', VIEW_W / 2, 78, 58, GOLD, 900, 'center');
  text(ctx, 'Spot the differences between the twin pictures', VIEW_W / 2, 126, 25, INK, 700, 'center');
  text(ctx, `12 levels · 3 scenes · ${totalStars(ui.save)} / 36 stars`, VIEW_W / 2, 162, 20, '#cfe3f5', 700, 'center');

  text(ctx, 'CHOOSE A LEVEL', VIEW_W / 2, 212, 20, '#ffe9b8', 900, 'center');

  for (const card of menuCards()) {
    const lv = LEVELS[card.level - 1];
    const theme = THEMES[(card.level - 1) % THEMES.length];
    const unlocked = isUnlocked(ui.save, card.level);
    const stars = ui.save.stars[card.level] || 0;
    const best = ui.save.bestTime[card.level];
    ctx.save();
    rr(ctx, card.x, card.y, card.w, card.h, 14);
    ctx.fillStyle = unlocked ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = unlocked ? 'rgba(255,179,64,0.7)' : 'rgba(255,255,255,0.18)';
    ctx.stroke();
    text(ctx, `LEVEL ${card.level}`, card.x + 18, card.y + 26, 22, unlocked ? INK : 'rgba(244,247,251,0.45)', 900);
    text(ctx, theme.name, card.x + 18, card.y + 54, 17, '#cfe3f5', 700);
    text(ctx, `${lv.diffs} differences · ${formatTime(lv.time)}`, card.x + 18, card.y + 78, 15, 'rgba(207,227,245,0.75)', 600);
    if (unlocked) {
      drawStars(ctx, card.x + 52, card.y + 106, stars, 11);
      if (best !== undefined) text(ctx, `best ${formatTime(best)}`, card.x + card.w - 16, card.y + 106, 15, '#ffe9b8', 700, 'right');
    } else {
      text(ctx, '🔒 locked', card.x + 18, card.y + 106, 16, 'rgba(244,247,251,0.5)', 700);
    }
    ctx.restore();
  }

  const dc = dailyCard();
  ctx.save();
  rr(ctx, dc.x, dc.y, dc.w, dc.h, 14);
  ctx.fillStyle = GOLD;
  ctx.fill();
  const dailyLabel = ui.dailyDone ? 'DAILY SCENE ✓ done today' : `DAILY SCENE · ${ui.dailyThemeName} · 7 differences`;
  text(ctx, dailyLabel, dc.x + dc.w / 2, dc.y + dc.h / 2 + 1, 22, '#4a2c04', 900, 'center');
  ctx.restore();
  text(ctx, 'Tap a difference on either picture · wrong tap −5s · H for a hint', VIEW_W / 2, 786, 16, 'rgba(207,227,245,0.7)', 600, 'center');
}

// ---------------------------------------------------------------------------
// Clear / fail cards, drawn over the finished playfield
// ---------------------------------------------------------------------------

export function endButtons(kind) {
  const y = 522;
  if (kind === 'clear') {
    return [
      { id: 'next', label: 'NEXT LEVEL', x: VIEW_W / 2 - 330, y, w: 210, h: 54 },
      { id: 'replay', label: 'REPLAY', x: VIEW_W / 2 - 105, y, w: 210, h: 54 },
      { id: 'menu', label: 'MENU', x: VIEW_W / 2 + 120, y, w: 210, h: 54 },
    ];
  }
  return [
    { id: 'retry', label: 'TRY AGAIN', x: VIEW_W / 2 - 225, y, w: 210, h: 54 },
    { id: 'menu', label: 'MENU', x: VIEW_W / 2 + 15, y, w: 210, h: 54 },
  ];
}

function drawEndCard(ctx, game, title, titleColor) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,36,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 640;
  const h = 310;
  const x = (VIEW_W - w) / 2;
  const y = 190;
  rr(ctx, x, y, w, h, 20);
  ctx.fillStyle = 'rgba(13,32,54,0.97)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  text(ctx, title, VIEW_W / 2, y + 48, 40, titleColor, 900, 'center');
  return { x, y, w, h };
}

export function drawClear(ctx, game, now) {
  drawPlay(ctx, game, now);
  const card = drawEndCard(ctx, game, 'LEVEL CLEAR!', GOLD);
  text(ctx, game.grade, VIEW_W / 2 - 150, card.y + 128, 84, '#ffe873', 900, 'center');
  drawStars(ctx, VIEW_W / 2 - 150, card.y + 196, game.stars, 17);
  const rows = [
    ['Time used', formatTime(game.timeTotal - game.timeLeft)],
    ['Mistakes', String(game.mistakes)],
    ['Best combo', `×${game.bestCombo}`],
    ['Score', String(game.score)],
  ];
  rows.forEach(([k, v], i) => {
    const ry = card.y + 104 + i * 34;
    text(ctx, k, VIEW_W / 2 - 40, ry, 21, '#cfe3f5', 700);
    text(ctx, v, card.x + card.w - 48, ry, 21, INK, 900, 'right');
  });
  text(ctx, `All ${game.diffs.length} differences circled on both pictures`, VIEW_W / 2, card.y + 268, 17, '#ffe9b8', 700, 'center');
  for (const b of endButtons('clear')) drawButton(ctx, b, { primary: b.id === 'next' });
}

export function drawFail(ctx, game, now) {
  drawPlay(ctx, game, now);
  const card = drawEndCard(ctx, game, 'TIME UP', '#ff8a8a');
  text(ctx, `You found ${game.foundCount} of ${game.diffs.length} differences.`, VIEW_W / 2, card.y + 116, 24, INK, 700, 'center');
  text(ctx, 'The missed ones are circled in red on both pictures.', VIEW_W / 2, card.y + 152, 19, '#cfe3f5', 600, 'center');
  text(ctx, `Score ${game.score} · Best combo ×${game.bestCombo} · Mistakes ${game.mistakes}`, VIEW_W / 2, card.y + 196, 20, '#ffe9b8', 700, 'center');
  for (const b of endButtons('fail')) drawButton(ctx, b, { primary: b.id === 'retry' });
}
