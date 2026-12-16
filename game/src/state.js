// Player progress: stars, best times and unlocks, kept in localStorage.
//
// The save is a tiny versioned JSON blob. A level unlocks when the one
// before it has been cleared; stars only ever improve. The daily scene
// records the date it was last cleared so the menu can show a tick.

const SAVE_KEY = 'lantern-pairs-save-v1';

function freshSave() {
  return { version: 1, stars: {}, bestTime: {}, dailyDone: '', muted: false };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw);
    if (parsed && parsed.version === 1) return { ...freshSave(), ...parsed };
    return freshSave();
  } catch {
    return freshSave();
  }
}

export function storeSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Storage can be unavailable (private mode); the game still plays.
  }
}

export function isUnlocked(save, levelN) {
  if (levelN <= 1) return true;
  return (save.stars[levelN - 1] || 0) > 0;
}

export function recordClear(save, levelN, stars, secondsUsed) {
  const prevStars = save.stars[levelN] || 0;
  if (stars > prevStars) save.stars[levelN] = stars;
  const prevBest = save.bestTime[levelN];
  if (prevBest === undefined || secondsUsed < prevBest) save.bestTime[levelN] = secondsUsed;
  storeSave(save);
}

export function totalStars(save) {
  return Object.values(save.stars).reduce((a, b) => a + b, 0);
}

export function todayStamp(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}
