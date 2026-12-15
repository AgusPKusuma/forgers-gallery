// Game state and rules for THE 3 A.M. HOTEL.
// Pure logic, no drawing: main.js renders whatever this holds.

import { ROOMS } from './rooms.js';

export const MODES = {
  rounds: { name: 'Rounds', blurb: '12 rooms in order, no clock pressure' },
  blitz:  { name: 'Blitz',  blurb: '90 seconds for the whole hotel' },
  zen:    { name: 'Zen',    blurb: 'no timer, no score, just looking' },
};

export function newGame(mode = 'rounds') {
  return {
    screen: 'play',          // play | rooms | done
    mode,
    roomIdx: 0,
    found: new Set(),        // diff indexes found in current room
    score: 0,
    streak: 0,
    bestStreak: 0,
    mistakes: 0,
    hintsUsed: 0,
    elapsed: 0,              // seconds in current room
    blitzLeft: 90,
    totalFound: 0,
    grades: {},              // roomIdx -> 'S'|'A'|'B'|'C'
    roomScores: {},
    message: 'Seven things moved while you slept. Find them.',
    messageKind: 'info',
    flashlight: false,
    loupe: false,
    hintPulse: null,         // {i, until} diff index being hinted
    lastFind: null,          // {i, at} for the ring animation
    shakeUntil: 0,
    startedAt: performance.now(),
  };
}

export function room(state) { return ROOMS[state.roomIdx]; }
export function remaining(state) { return room(state).diffs.length - state.found.size; }

export function gradeFor(state) {
  const t = state.elapsed, m = state.mistakes, h = state.hintsUsed;
  if (t <= 75 && m === 0 && h === 0) return 'S';
  if (t <= 130 && m <= 2 && h <= 1) return 'A';
  if (t <= 210 && m <= 5) return 'B';
  return 'C';
}

// A click at panel-fraction (fx, fy). Returns 'found' | 'miss' | 'again'.
export function clickAt(state, fx, fy) {
  const diffs = room(state).diffs;
  let best = -1, bestD = 1e9;
  diffs.forEach((d, i) => {
    // 'moved'/'extra' betrayals sit a little right of the anchor;
    // accept clicks around both the anchor and the shifted spot.
    for (const ox of [0, 0.055, 0.085]) {
      const dist = Math.hypot(fx - (d.x + ox), (fy - d.y) * 1.16);
      if (dist < bestD) { bestD = dist; best = i; }
    }
  });
  if (bestD <= diffs[best].r) {
    if (state.found.has(best)) return 'again';
    state.found.add(best);
    state.totalFound++;
    state.streak++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const speedBonus = Math.max(0, 60 - Math.floor(state.elapsed / 4));
    const gained = state.mode === 'zen' ? 0 : 200 + state.streak * 25 + speedBonus;
    state.score += gained;
    state.lastFind = { i: best, at: performance.now() };
    state.message = diffs[best].label + (gained ? `  +${gained}` : '');
    state.messageKind = 'good';
    if (state.found.size === diffs.length) finishRoom(state);
    return 'found';
  }
  state.mistakes++;
  state.streak = 0;
  if (state.mode !== 'zen') state.score = Math.max(0, state.score - 40);
  state.message = 'Nothing moved there. The hotel is patient. −40';
  state.messageKind = 'bad';
  state.shakeUntil = performance.now() + 260;
  return 'miss';
}

export function finishRoom(state) {
  const g = gradeFor(state);
  state.grades[state.roomIdx] = g;
  state.roomScores[state.roomIdx] = state.score;
  state.message = `${room(state).name} settled — grade ${g}. ` +
    (state.roomIdx < ROOMS.length - 1 ? 'The next door is already open.' : 'The hotel sleeps again.');
  state.messageKind = 'good';
  state.screen = state.roomIdx < ROOMS.length - 1 ? 'play' : 'done';
  state.justFinished = state.roomIdx;
}

export function nextRoom(state) {
  if (state.roomIdx >= ROOMS.length - 1) { state.screen = 'done'; return; }
  state.roomIdx++;
  state.found = new Set();
  state.elapsed = 0;
  state.mistakes = 0;
  state.hintsUsed = 0;
  state.streak = 0;
  state.hintPulse = null;
  state.message = `${room(state).name}. ${room(state).tag}.`;
  state.messageKind = 'info';
  state.screen = 'play';
}

export function goToRoom(state, idx) {
  state.roomIdx = idx;
  state.found = new Set();
  state.elapsed = 0;
  state.mistakes = 0;
  state.hintsUsed = 0;
  state.streak = 0;
  state.hintPulse = null;
  state.message = `${room(state).name}. ${room(state).tag}.`;
  state.messageKind = 'info';
  state.screen = 'play';
}

// Hint: pulse one unfound difference, costs points and the streak.
export function useHint(state) {
  const open = room(state).diffs.map((d, i) => i).filter(i => !state.found.has(i));
  if (!open.length) return null;
  const i = open[Math.floor(Math.random() * open.length)];
  state.hintsUsed++;
  state.streak = 0;
  if (state.mode !== 'zen') state.score = Math.max(0, state.score - 150);
  state.hintPulse = { i, until: performance.now() + 2400 };
  state.message = 'A floorboard creaks near something that moved. −150';
  state.messageKind = 'info';
  return i;
}

export function tick(state, dt) {
  if (state.screen !== 'play') return;
  if (state.found.size === room(state).diffs.length) return;
  state.elapsed += dt;
  if (state.mode === 'blitz') {
    state.blitzLeft -= dt;
    if (state.blitzLeft <= 0) {
      state.blitzLeft = 0;
      state.screen = 'done';
      state.message = 'Dawn. The hotel keeps its remaining secrets.';
    }
  }
}

export function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
