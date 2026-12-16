// Lantern Pairs — boot, game loop and screen flow.
//
// The game object holds one level in progress: the original scene, its
// mutated twin, the placed differences and the running tallies (score,
// combo, mistakes, hints, clock). Screens are menu / play / clear / fail;
// the loop ticks the clock, ages particles, decays the wrong-tap shake and
// promotes a finished level to its clear card the moment the last
// difference falls.

import { buildScene } from './scenes.js';
import { injectDifferences } from './differences.js';
import { levelDef, themeForLevel, gradeFor, DAILY, dailySeed, dailyTheme, HINTS_PER_LEVEL } from './levels.js';
import { makeRng, mixSeed } from './random.js';
import { loadSave, recordClear, totalStars, todayStamp, storeSave } from './state.js';
import { setMuted, playClear, playTick } from './audio.js';
import { drawPlay, drawMenu, drawClear, drawFail, PANEL_L, PANEL_R, VIEW_W, VIEW_H } from './render.js';
import { handleClick, useHint } from './input.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 7);
const shotMode = !!shotName;

const save = loadSave();
setMuted(save.muted);

const ui = {
  save,
  totalStars: totalStars(save),
  menuScene: buildScene('harbor', 20261216),
  dailyThemeName: dailyTheme().name,
  dailyDone: save.dailyDone === todayStamp(),
};

const game = {
  screen: 'menu',
  level: 1,
  daily: false,
  themeName: '',
  original: null,
  twin: null,
  diffs: [],
  foundCount: 0,
  score: 0,
  combo: 0,
  bestCombo: 0,
  mistakes: 0,
  hintsLeft: HINTS_PER_LEVEL,
  timeLeft: 0,
  timeTotal: 0,
  hintDiff: null,
  hintUntil: 0,
  particles: [],
  shake: 0,
  foundLabels: [],
  lastGain: 0,
  revealAll: false,
  grade: '',
  stars: 0,
  muted: save.muted,
  seed: 0,
};

function startLevel(n, seed) {
  const def = levelDef(n);
  const theme = themeForLevel(n);
  const levelSeed = seed !== undefined ? mixSeed(n * 7919, seed) : mixSeed(n, Math.floor(Math.random() * 1e9));
  const rng = makeRng(levelSeed);
  const scene = buildScene(theme.id, levelSeed);
  const { original, twin, diffs } = injectDifferences(scene, def.quota, rng);
  Object.assign(game, {
    screen: 'play',
    level: n,
    daily: false,
    themeName: theme.name,
    original,
    twin,
    diffs,
    foundCount: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    mistakes: 0,
    hintsLeft: HINTS_PER_LEVEL,
    timeLeft: def.time,
    timeTotal: def.time,
    hintDiff: null,
    hintUntil: 0,
    particles: [],
    shake: 0,
    foundLabels: [],
    lastGain: 0,
    revealAll: false,
    grade: '',
    stars: 0,
    seed: levelSeed,
  });
}

function startDaily() {
  const theme = dailyTheme();
  const levelSeed = mixSeed(dailySeed(), 4242);
  const rng = makeRng(levelSeed);
  const scene = buildScene(theme.id, levelSeed);
  const { original, twin, diffs } = injectDifferences(scene, DAILY.quota, rng);
  Object.assign(game, {
    screen: 'play',
    level: 0,
    daily: true,
    themeName: theme.name,
    original,
    twin,
    diffs,
    foundCount: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    mistakes: 0,
    hintsLeft: HINTS_PER_LEVEL,
    timeLeft: DAILY.time,
    timeTotal: DAILY.time,
    hintDiff: null,
    hintUntil: 0,
    particles: [],
    shake: 0,
    foundLabels: [],
    lastGain: 0,
    revealAll: false,
    grade: '',
    stars: 0,
    seed: levelSeed,
  });
}

function finishClear() {
  const { grade, stars } = gradeFor({ timeLeft: game.timeLeft, timeTotal: game.timeTotal, mistakes: game.mistakes });
  game.grade = grade;
  game.stars = stars;
  game.screen = 'clear';
  playClear();
  if (!shotMode) {
    const used = Math.round(game.timeTotal - game.timeLeft);
    if (game.daily) {
      save.dailyDone = todayStamp();
      storeSave(save);
      ui.dailyDone = true;
    } else {
      recordClear(save, game.level, stars, used);
    }
    ui.totalStars = totalStars(save);
  }
}

function finishFail() {
  game.screen = 'fail';
  game.revealAll = true;
}

function applyAction(action) {
  if (!action) return;
  if (action.type === 'start-level') startLevel(action.level);
  else if (action.type === 'start-daily') startDaily();
  else if (action.type === 'menu') game.screen = 'menu';
  else if (action.type === 'restart') {
    if (game.daily) startDaily();
    else startLevel(game.level);
  } else if (action.type === 'next-level') {
    if (game.daily || game.level >= 12) game.screen = 'menu';
    else startLevel(game.level + 1);
  } else if (action.type === 'toggle-mute') {
    game.muted = !game.muted;
    save.muted = game.muted;
    setMuted(game.muted);
    storeSave(save);
  }
}

function canvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('click', (event) => {
  const { x, y } = canvasCoords(event);
  const now = performance.now() / 1000;
  applyAction(handleClick(game, ui, x, y, now));
});

window.addEventListener('keydown', (event) => {
  const now = performance.now() / 1000;
  const key = event.key.toLowerCase();
  if (key === 'h') useHint(game, now);
  else if (key === 'm') applyAction({ type: 'toggle-mute' });
  else if (key === 'escape') game.screen = 'menu';
  else if (key === 'r' && (game.screen === 'play' || game.screen === 'clear' || game.screen === 'fail')) {
    applyAction({ type: 'restart' });
  }
});

// Inspection hook for automated playtests: the same state the player sees.
window.__gameState = () => ({
  screen: game.screen,
  level: game.level,
  found: game.foundCount,
  total: game.diffs.length,
  score: game.score,
  hintsLeft: game.hintsLeft,
  diffs: game.diffs.map((d) => ({ id: d.id, tier: d.tier, x: d.x, y: d.y, r: d.r, found: d.found })),
  panels: { left: PANEL_L, right: PANEL_R },
  view: { w: VIEW_W, h: VIEW_H },
});

let lastNow = performance.now() / 1000;
let lastTickSecond = -1;
let framesDrawn = 0;

function loop() {
  const now = performance.now() / 1000;
  const dt = Math.min(0.1, now - lastNow);
  lastNow = now;

  if (game.screen === 'play' && !shotMode) {
    game.timeLeft -= dt;
    const whole = Math.ceil(game.timeLeft);
    if (whole <= 5 && whole >= 1 && whole !== lastTickSecond) {
      lastTickSecond = whole;
      playTick();
    }
    if (game.foundCount >= game.diffs.length && game.diffs.length > 0) finishClear();
    else if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      finishFail();
    }
  }
  if (game.screen === 'play' && shotMode) {
    if (game.foundCount >= game.diffs.length && game.diffs.length > 0) finishClear();
  }

  game.shake = Math.max(0, game.shake - dt * 3);
  for (const p of game.particles) {
    p.age = now - p.born;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  game.particles = game.particles.filter((p) => p.age < p.life);

  if (game.screen === 'menu') drawMenu(ctx, ui);
  else if (game.screen === 'play') drawPlay(ctx, game, now);
  else if (game.screen === 'clear') drawClear(ctx, game, now);
  else if (game.screen === 'fail') drawFail(ctx, game, now);

  framesDrawn += 1;
  if (shotMode && framesDrawn >= 3) window.__shotReady = true;
  requestAnimationFrame(loop);
}

if (shotMode) {
  setupShot(game, ui, shotName, shotSeed, startLevel, performance.now() / 1000);
}

requestAnimationFrame(loop);
