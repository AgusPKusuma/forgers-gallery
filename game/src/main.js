// THE 3 A.M. HOTEL — main loop, layout, input.
// Twin panels fill the screen: the room as it was, the room as it is.
// Click either panel. H hint · F flashlight · L loupe · R rooms ·
// 1/2/3 modes · N next room · arrows move a keyboard reticle, Enter clicks.

import { ROOMS, TOTAL_DIFFS } from './rooms.js';
import { drawRoom } from './render-room.js';
import * as S from './state.js';
import { sfx, startMusic, ensureAudio } from './audio.js';

const W = 1280, H = 800;
const PANEL = { y: 124, w: 604, h: 512, lx: 24, rx: 652 };
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

let state = S.newGame('rounds');
let mouse = { x: W / 2, y: H / 2, panel: -1 };
let reticle = { fx: 0.5, fy: 0.5, panel: 1, on: false };
let buttons = [];   // {x,y,w,h,label,action,active} rebuilt each frame

const params = new URLSearchParams(location.search);

// ---------- deterministic screenshot states (?shot=...) ----------
function applyShot(name) {
  if (name === 'cover') {
    state = S.newGame('rounds');
    state.roomIdx = 0;
    [0, 1, 3].forEach(i => state.found.add(i));
    state.totalFound = 3; state.score = 1840; state.streak = 4; state.bestStreak = 4;
    state.elapsed = 83;
    state.message = 'The desk bell turned copper.  +285';
    state.messageKind = 'good';
    mouse = { x: PANEL.rx + 0.70 * PANEL.w, y: PANEL.y + 0.50 * PANEL.h, panel: 1 };
  } else if (name === 'flashlight') {
    state = S.newGame('rounds');
    state.roomIdx = 4;
    [0, 4].forEach(i => state.found.add(i));
    state.totalFound = 16; state.score = 3920; state.streak = 3; state.elapsed = 64;
    state.flashlight = true;
    state.grades = { 0: 'S', 1: 'A', 2: 'A', 3: 'B' };
    state.message = 'Flashlight on. The observatory keeps its secrets in the dark.';
    mouse = { x: PANEL.rx + 0.62 * PANEL.w, y: PANEL.y + 0.42 * PANEL.h, panel: 1 };
  } else if (name === 'rooms') {
    state = S.newGame('rounds');
    state.screen = 'rooms';
    state.grades = { 0: 'S', 1: 'A', 2: 'A', 3: 'B', 4: 'S', 5: 'A' };
    state.totalFound = 42; state.score = 9640; state.bestStreak = 9;
    state.roomIdx = 6;
  } else if (name === 'pool') {
    state = S.newGame('blitz');
    state.roomIdx = 3;
    [0, 1, 2, 4, 5].forEach(i => state.found.add(i));
    state.totalFound = 26; state.score = 6110; state.streak = 6; state.bestStreak = 6;
    state.elapsed = 47; state.blitzLeft = 58;
    state.loupe = true;
    state.message = 'The palm pot slid to the tiles.  +340';
    state.messageKind = 'good';
    mouse = { x: PANEL.rx + 0.78 * PANEL.w, y: PANEL.y + 0.80 * PANEL.h, panel: 1 };
  }
}
if (params.get('shot')) applyShot(params.get('shot'));

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(str, x, y, size, color, align = 'left', font = 'Georgia, serif', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function pill(x, y, label, value, accent) {
  const w = 138;
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; rr(x, y, w, 52, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(201,163,92,0.55)'; ctx.lineWidth = 1.5; rr(x, y, w, 52, 12); ctx.stroke();
  text(label, x + w / 2, y + 15, 13, '#cbb98f', 'center', 'Verdana, sans-serif');
  text(value, x + w / 2, y + 37, 23, accent || '#fdf6e3', 'center');
  return w;
}
function button(x, y, w, label, action, active) {
  const h = 44;
  ctx.fillStyle = active ? '#c9a35c' : 'rgba(255,255,255,0.08)';
  rr(x, y, w, h, 11); ctx.fill();
  ctx.strokeStyle = 'rgba(201,163,92,0.7)'; ctx.lineWidth = 1.5; rr(x, y, w, h, 11); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, 17, active ? '#241a30' : '#fdf6e3', 'center', 'Verdana, sans-serif');
  buttons.push({ x, y, w, h, action });
}

function drawHeader() {
  text('THE 3 A.M. HOTEL', 26, 40, 44, '#fdf6e3');
  text('12 rooms · 84 things that moved · spot the difference', 28, 82, 21, '#e8c476', 'left', 'Verdana, sans-serif', 'normal');
  const r = S.room(state);
  const clock = state.mode === 'blitz' ? S.fmtTime(Math.max(0, state.blitzLeft))
    : state.mode === 'zen' ? 'zen' : S.fmtTime(state.elapsed);
  let x = W - 26 - 138 * 4 - 12 * 3;
  pill(x, 18, state.mode === 'blitz' ? 'DAWN IN' : 'TIME', clock, state.mode === 'blitz' && state.blitzLeft < 20 ? '#ff8a7a' : null); x += 150;
  pill(x, 18, 'STREAK', state.streak ? `×${state.streak}` : '—', '#ffd98a'); x += 150;
  pill(x, 18, 'SCORE', state.mode === 'zen' ? '—' : String(state.score)); x += 150;
  pill(x, 18, 'ROOM', `${r.no} / 12`);
  text(`${r.name} — ${r.tag}`, 28, 108, 17, '#cbb98f', 'left', 'Georgia, serif', 'italic');
  text(state.mode === 'zen' ? 'Zen: no timer, no score' : `${S.MODES[state.mode].name} mode`,
    W - 28, 108, 16, '#cbb98f', 'right', 'Verdana, sans-serif', 'normal');
}

function drawMarkers(px) {
  const r = S.room(state), now = performance.now();
  r.diffs.forEach((d, i) => {
    const cx = px + d.x * PANEL.w, cy = PANEL.y + d.y * PANEL.h;
    if (state.found.has(i)) {
      const age = state.lastFind && state.lastFind.i === i ? (now - state.lastFind.at) / 450 : 1;
      const rad = 34 * (age < 1 ? 1.7 - 0.7 * age : 1);
      ctx.strokeStyle = '#7be495'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(20,60,30,.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, rad + 4, 0, 7); ctx.stroke();
      ctx.fillStyle = '#7be495';
      ctx.beginPath(); ctx.arc(cx + rad * 0.72, cy - rad * 0.72, 13, 0, 7); ctx.fill();
      text('✓', cx + rad * 0.72, cy - rad * 0.71, 17, '#12351d', 'center', 'Verdana, sans-serif');
    } else if (state.hintPulse && state.hintPulse.i === i && now < state.hintPulse.until) {
      const pulse = 30 + Math.sin(now / 160) * 9;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.setLineDash([9, 7]);
      ctx.beginPath(); ctx.arc(cx, cy, pulse, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
  });
}

function drawPanels() {
  const r = S.room(state);
  const shake = performance.now() < state.shakeUntil
    ? Math.sin(performance.now() / 28) * 5 : 0;
  ctx.save(); ctx.translate(shake, 0);
  drawRoom(ctx, PANEL.lx, PANEL.y, PANEL.w, PANEL.h, r, 0);
  drawRoom(ctx, PANEL.rx, PANEL.y, PANEL.w, PANEL.h, r, 1);
  // panel captions
  for (const [px, label] of [[PANEL.lx, 'BEFORE MIDNIGHT'], [PANEL.rx, 'AFTER 3 A.M.']]) {
    ctx.fillStyle = 'rgba(16,12,26,.82)'; rr(px + 14, PANEL.y + 12, 196, 34, 9); ctx.fill();
    text(label, px + 112, PANEL.y + 30, 16, '#e8c476', 'center', 'Verdana, sans-serif');
  }
  drawMarkers(PANEL.lx);
  drawMarkers(PANEL.rx);
  ctx.restore();

  if (state.flashlight) {
    // darkness layer with two torch holes (cursor + twin mirror),
    // punched out of an offscreen canvas so the game stays intact
    const dark = document.createElement('canvas');
    dark.width = W; dark.height = PANEL.h;
    const dc = dark.getContext('2d');
    dc.fillStyle = 'rgba(4,6,18,0.80)';
    dc.fillRect(PANEL.lx, 0, PANEL.w, PANEL.h);
    dc.fillRect(PANEL.rx, 0, PANEL.w, PANEL.h);
    const mirrorX = mouse.panel === 1 ? mouse.x - (PANEL.rx - PANEL.lx) : mouse.x + (PANEL.rx - PANEL.lx);
    dc.globalCompositeOperation = 'destination-out';
    for (const hx of [mouse.x, mirrorX]) {
      const hole = dc.createRadialGradient(hx, mouse.y - PANEL.y, 40, hx, mouse.y - PANEL.y, 165);
      hole.addColorStop(0, 'rgba(0,0,0,1)');
      hole.addColorStop(0.75, 'rgba(0,0,0,0.92)');
      hole.addColorStop(1, 'rgba(0,0,0,0)');
      dc.fillStyle = hole;
      dc.beginPath(); dc.arc(hx, mouse.y - PANEL.y, 165, 0, 7); dc.fill();
    }
    ctx.drawImage(dark, 0, PANEL.y);
    for (const hx of [mouse.x, mirrorX]) {
      const beam = ctx.createRadialGradient(hx, mouse.y, 60, hx, mouse.y, 175);
      beam.addColorStop(0, 'rgba(255,225,160,0.10)');
      beam.addColorStop(0.85, 'rgba(255,225,160,0.16)');
      beam.addColorStop(1, 'rgba(255,225,160,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.arc(hx, mouse.y, 175, 0, 7); ctx.fill();
    }
  }

  if (state.loupe && mouse.panel >= 0) {
    // magnifier inset: re-render the room zoomed around the cursor
    const px = mouse.panel === 1 ? PANEL.rx : PANEL.lx;
    const fx = (mouse.x - px) / PANEL.w, fy = (mouse.y - PANEL.y) / PANEL.h;
    const R = 96, zoom = 2.1;
    ctx.save();
    ctx.beginPath(); ctx.arc(mouse.x, mouse.y, R, 0, 7); ctx.clip();
    ctx.translate(mouse.x, mouse.y); ctx.scale(zoom, zoom);
    ctx.translate(-(px + fx * PANEL.w), -(PANEL.y + fy * PANEL.h));
    drawRoom(ctx, px, PANEL.y, PANEL.w, PANEL.h, r, mouse.panel);
    ctx.restore();
    ctx.strokeStyle = '#c9a35c'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(mouse.x, mouse.y, R, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mouse.x + R * 0.7, mouse.y + R * 0.7);
    ctx.lineTo(mouse.x + R * 1.25, mouse.y + R * 1.25); ctx.stroke();
    drawMarkers(px); // keep found rings visible under the glass edge
  }

  if (reticle.on) {
    const px = reticle.panel === 1 ? PANEL.rx : PANEL.lx;
    const cx = px + reticle.fx * PANEL.w, cy = PANEL.y + reticle.fy * PANEL.h;
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy); ctx.lineTo(cx - 14, cy);
    ctx.moveTo(cx + 14, cy); ctx.lineTo(cx + 42, cy);
    ctx.moveTo(cx, cy - 42); ctx.lineTo(cx, cy - 14);
    ctx.moveTo(cx, cy + 14); ctx.lineTo(cx, cy + 42);
    ctx.stroke();
  }
}

function drawFooter() {
  const found = state.found.size, left = S.remaining(state);
  const y = PANEL.y + PANEL.h + 18;
  // the counter the whole game hangs on
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; rr(24, y, 560, 62, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(201,163,92,0.6)'; ctx.lineWidth = 1.5; rr(24, y, 560, 62, 14); ctx.stroke();
  text(`${found} of 7 moved — ${left} still hiding`, 304, y + 32, 31, '#fdf6e3', 'center');
  // progress pips
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i < found ? '#7be495' : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(52 + i * 34, y + 84, 11, 0, 7); ctx.fill();
    if (i < found) text('✓', 52 + i * 34, y + 85, 14, '#12351d', 'center', 'Verdana, sans-serif');
  }
  text(`hotel total ${state.totalFound} / ${TOTAL_DIFFS}`, 310, y + 85, 17, '#cbb98f', 'left', 'Verdana, sans-serif', 'normal');

  const msgColor = state.messageKind === 'good' ? '#9be7ae'
    : state.messageKind === 'bad' ? '#ffab9e' : '#e8dcc0';
  text(state.message, 24, y + 122, 20, msgColor, 'left', 'Georgia, serif', 'italic');

  // controls, right side
  const bx = 620, by = y;
  const roomDone = left === 0;
  if (roomDone && state.screen === 'play') {
    button(bx, by, 300, state.roomIdx < 11 ? 'Next room  →  (N)' : 'Finish the night', () => { S.nextRoom(state); sfx('room'); }, true);
  } else {
    button(bx, by, 196, 'Hint  −150  (H)', () => { if (S.useHint(state) !== null) sfx('hint'); }, false);
    button(bx + 208, by, 196, state.flashlight ? 'Flashlight ON (F)' : 'Flashlight (F)',
      () => { state.flashlight = !state.flashlight; sfx('click'); }, state.flashlight);
    button(bx + 416, by, 196, state.loupe ? 'Loupe ON (L)' : 'Loupe (L)',
      () => { state.loupe = !state.loupe; sfx('click'); }, state.loupe);
  }
  button(bx, by + 56, 196, 'Rooms (R)', () => { state.screen = 'rooms'; sfx('click'); }, false);
  button(bx + 208, by + 56, 196, `Mode: ${S.MODES[state.mode].name}`,
    () => cycleMode(), false);
  button(bx + 416, by + 56, 196, 'Restart room',
    () => { S.goToRoom(state, state.roomIdx); sfx('click'); }, false);
  text('click either panel · arrows + Enter also hunt · 1 Rounds  2 Blitz  3 Zen',
    bx, by + 122, 16, '#9d8f6f', 'left', 'Verdana, sans-serif', 'normal');
}

function cycleMode() {
  const order = ['rounds', 'blitz', 'zen'];
  const next = order[(order.indexOf(state.mode) + 1) % 3];
  const keep = { grades: state.grades, roomIdx: state.roomIdx };
  state = S.newGame(next);
  state.grades = keep.grades;
  S.goToRoom(state, keep.roomIdx);
  state.message = `${S.MODES[next].name}: ${S.MODES[next].blurb}.`;
  sfx('click');
}

function drawRooms() {
  text('THE 3 A.M. HOTEL', 26, 44, 42, '#fdf6e3');
  text('choose a room — grades stay on the door', 28, 84, 20, '#e8c476', 'left', 'Verdana, sans-serif', 'normal');
  text(`found ${state.totalFound} / ${TOTAL_DIFFS} · score ${state.score} · best streak ×${state.bestStreak}`,
    W - 28, 56, 20, '#fdf6e3', 'right', 'Verdana, sans-serif', 'normal');
  const cols = 4, cw = 296, ch = 196, x0 = 28, y0 = 116;
  ROOMS.forEach((r, i) => {
    const x = x0 + (i % cols) * (cw + 12), y = y0 + Math.floor(i / cols) * (ch + 14);
    ctx.save();
    rr(x, y, cw, ch, 14); ctx.clip();
    drawRoom(ctx, x, y, cw, ch - 44, r, 1);
    ctx.restore();
    ctx.strokeStyle = i === state.roomIdx ? '#ffd166' : 'rgba(201,163,92,0.6)';
    ctx.lineWidth = i === state.roomIdx ? 4 : 2;
    rr(x, y, cw, ch, 14); ctx.stroke();
    ctx.fillStyle = 'rgba(16,12,26,.88)'; ctx.fillRect(x, y + ch - 44, cw, 44);
    text(`${r.no}. ${r.name}`, x + 14, y + ch - 22, 19, '#fdf6e3');
    const g = state.grades[i];
    if (g) {
      ctx.fillStyle = g === 'S' ? '#ffd166' : g === 'A' ? '#7be495' : g === 'B' ? '#9fd8d2' : '#cbb98f';
      ctx.beginPath(); ctx.arc(x + cw - 30, y + 30, 22, 0, 7); ctx.fill();
      text(g, x + cw - 30, y + 31, 24, '#241a30', 'center');
      text('7 / 7 found', x + cw - 14, y + ch - 22, 16, '#9be7ae', 'right', 'Verdana, sans-serif', 'normal');
    } else {
      text('7 hiding', x + cw - 14, y + ch - 22, 16, '#cbb98f', 'right', 'Verdana, sans-serif', 'normal');
    }
    buttons.push({ x, y, w: cw, h: ch, action: () => { S.goToRoom(state, i); sfx('room'); } });
  });
  button(28, H - 62, 220, '← Back to the hunt', () => { state.screen = 'play'; }, true);
  text('S = under 75s, no misses, no hints · A / B / C for slower, messier nights',
    270, H - 40, 17, '#cbb98f', 'left', 'Verdana, sans-serif', 'normal');
}

function drawDone() {
  drawHeader(); drawPanels(); drawFooter();
  ctx.fillStyle = 'rgba(10,8,20,0.72)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#241a30'; rr(W / 2 - 360, 190, 720, 420, 22); ctx.fill();
  ctx.strokeStyle = '#c9a35c'; ctx.lineWidth = 3; rr(W / 2 - 360, 190, 720, 420, 22); ctx.stroke();
  text('DAWN', W / 2, 262, 64, '#fdf6e3', 'center');
  const settled = Object.keys(state.grades).length;
  text(`You settled ${settled} of 12 rooms and caught ${state.totalFound} of ${TOTAL_DIFFS} things that moved.`,
    W / 2, 330, 22, '#e8dcc0', 'center', 'Georgia, serif', 'normal');
  text(`score ${state.score} · best streak ×${state.bestStreak}`,
    W / 2, 372, 24, '#ffd98a', 'center', 'Verdana, sans-serif');
  const grades = ROOMS.map((r, i) => state.grades[i] || '·').join('  ');
  text(grades, W / 2, 428, 30, '#9be7ae', 'center', 'Verdana, sans-serif');
  text('grades by room, 1 to 12', W / 2, 462, 16, '#cbb98f', 'center', 'Verdana, sans-serif', 'normal');
  button(W / 2 - 320, 500, 300, 'Play the night again', () => { state = S.newGame(state.mode); sfx('room'); }, true);
  button(W / 2 + 20, 500, 300, 'Room select', () => { state.screen = 'rooms'; }, false);
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  if (!params.get('shot')) S.tick(state, dt);
  buttons = [];
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1d1530'); bg.addColorStop(1, '#120d20');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  if (state.screen === 'rooms') drawRooms();
  else if (state.screen === 'done') drawDone();
  else { drawHeader(); drawPanels(); drawFooter(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- input ----------
function panelAt(x, y) {
  if (y < PANEL.y || y > PANEL.y + PANEL.h) return -1;
  if (x >= PANEL.lx && x <= PANEL.lx + PANEL.w) return 0;
  if (x >= PANEL.rx && x <= PANEL.rx + PANEL.w) return 1;
  return -1;
}
function hunt(panel, fx, fy) {
  if (state.screen !== 'play' || S.remaining(state) === 0) return;
  const res = S.clickAt(state, fx, fy);
  if (res === 'found') { sfx('found'); if (S.remaining(state) === 0) sfx('room'); }
  else if (res === 'miss') sfx('miss');
}
function toLocal(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) * W / rect.width, y: (e.clientY - rect.top) * H / rect.height };
}
canvas.addEventListener('pointermove', e => {
  const p = toLocal(e);
  mouse = { ...p, panel: panelAt(p.x, p.y) };
});
canvas.addEventListener('pointerdown', e => {
  ensureAudio(); startMusic();
  const p = toLocal(e);
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return; }
  }
  const panel = panelAt(p.x, p.y);
  if (panel >= 0) {
    const px = panel === 1 ? PANEL.rx : PANEL.lx;
    reticle = { fx: (p.x - px) / PANEL.w, fy: (p.y - PANEL.y) / PANEL.h, panel, on: false };
    hunt(panel, reticle.fx, reticle.fy);
  }
});
window.addEventListener('keydown', e => {
  ensureAudio(); startMusic();
  const k = e.key.toLowerCase();
  if (k === 'h') { if (S.useHint(state) !== null) sfx('hint'); }
  else if (k === 'f') state.flashlight = !state.flashlight;
  else if (k === 'l') state.loupe = !state.loupe;
  else if (k === 'r') state.screen = state.screen === 'rooms' ? 'play' : 'rooms';
  else if (k === 'n' && S.remaining(state) === 0) { S.nextRoom(state); sfx('room'); }
  else if (k === '1' || k === '2' || k === '3') {
    const mode = ['rounds', 'blitz', 'zen'][Number(k) - 1];
    if (mode !== state.mode) { const idx = state.roomIdx; state = S.newGame(mode); S.goToRoom(state, idx); }
  } else if (k.startsWith('arrow')) {
    e.preventDefault();
    reticle.on = true;
    const step = e.shiftKey ? 0.012 : 0.035;
    if (k === 'arrowleft') reticle.fx = Math.max(0, reticle.fx - step);
    if (k === 'arrowright') reticle.fx = Math.min(1, reticle.fx + step);
    if (k === 'arrowup') reticle.fy = Math.max(0, reticle.fy - step);
    if (k === 'arrowdown') reticle.fy = Math.min(1, reticle.fy + step);
    mouse = {
      x: (reticle.panel === 1 ? PANEL.rx : PANEL.lx) + reticle.fx * PANEL.w,
      y: PANEL.y + reticle.fy * PANEL.h, panel: reticle.panel,
    };
  } else if (k === 'enter' || k === ' ') {
    e.preventDefault();
    if (reticle.on) hunt(reticle.panel, reticle.fx, reticle.fy);
  } else if (k === 'tab') {
    e.preventDefault();
    reticle.panel = reticle.panel === 1 ? 0 : 1; reticle.on = true;
  }
});

// ---------- audit / playtest hooks (used by the maker's checks) ----------
window.__hotel = {
  state: () => state,
  rooms: ROOMS,
  clickDiff(roomIdx, diffIdx) {
    S.goToRoom(state, roomIdx);
    const d = ROOMS[roomIdx].diffs[diffIdx];
    return S.clickAt(state, d.x, d.y);
  },
  // For every one of the 84 differences: render the right panel with
  // and without that single betrayal and count changed pixels inside
  // the click radius. A difference nobody can see fails here.
  pixelAudit() {
    const w = PANEL.w, h = PANEL.h;
    const mk = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
    const results = [];
    ROOMS.forEach((r, ri) => {
      const full = mk(), fctx = full.getContext('2d');
      drawRoom(fctx, 0, 0, w, h, r, 1);
      const fullData = fctx.getImageData(0, 0, w, h).data;
      r.diffs.forEach((d, di) => {
        const cv = mk(), cx2 = cv.getContext('2d');
        drawRoom(cx2, 0, 0, w, h, r, 1, di);
        const data = cx2.getImageData(0, 0, w, h).data;
        const cxp = d.x * w, cyp = d.y * h, rad = d.r * w * 1.9;
        let changed = 0;
        for (let y = Math.max(0, cyp - rad | 0); y < Math.min(h, cyp + rad); y++) {
          for (let x = Math.max(0, cxp - rad | 0); x < Math.min(w, cxp + rad); x++) {
            if (Math.hypot(x - cxp, y - cyp) > rad) continue;
            const o = (y * w + x) * 4;
            if (Math.abs(data[o] - fullData[o]) + Math.abs(data[o + 1] - fullData[o + 1]) +
                Math.abs(data[o + 2] - fullData[o + 2]) > 60) changed++;
          }
        }
        results.push({ room: ri + 1, diff: di + 1, obj: d.obj, kind: d.kind, changed });
      });
    });
    return results;
  },
};
if (params.get('audit')) {
  const res = window.__hotel.pixelAudit();
  const min = Math.min(...res.map(r => r.changed));
  const weak = res.filter(r => r.changed < 250);
  document.title = `AUDIT total=${res.length} min=${min} weak=${weak.length}`;
  document.body.dataset.audit = JSON.stringify({ total: res.length, min, weak, res });
}
if (params.get('playtest')) {
  // Click every difference in every room through the real rules.
  let found = 0, tries = 0;
  ROOMS.forEach((r, ri) => {
    S.goToRoom(state, ri);
    r.diffs.forEach(d => { tries++; if (S.clickAt(state, d.x, d.y) === 'found') found++; });
  });
  const miss = (() => { S.goToRoom(state, 0); return S.clickAt(state, 0.5, 0.36); })();
  document.title = `PLAYTEST found=${found}/${tries} miss=${miss} grades=${Object.keys(state.grades).length}`;
}
