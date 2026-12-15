// main.js — Twinlight Atelier game state and rules. Owns the clock, the
// score, streaks, hints and screen flow; paint.js draws the pictures,
// hud.js draws the frame, effects.js the juice, audio.js the chimes.
// Deterministic screenshot modes (?shot=cover|play|late|win) pose real
// mid-hunt states so the entry screenshots are honest renders of play.

import { LEVELS, PANEL_W, PANEL_H, TOTAL_DIFFERENCES } from './scenes.js';
import { PAINTERS } from './paint.js';
import { Effects } from './effects.js';
import { sfx } from './audio.js';
import {
  VIEW_W, VIEW_H, PANEL_L, PANEL_R, BUTTONS, TITLE_START,
  drawBackdrop, drawPanelFrame, drawPanelChip, drawHeader, drawFooter, drawTitle,
  drawLevelWin, drawFinal, drawPaused, drawTimeUp, levelCardRect, starsFor,
} from './hud.js';

const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const S = {
  screen: 'title',            // title | playing | paused | levelwin | timeup | final
  levelIndex: 0,
  found: new Set(),           // difference ids found this level
  foundAt: new Map(),         // id -> clock time, for the marker pop
  timeLeft: LEVELS[0].seconds,
  score: 0, streak: 0, bestStreak: 0,
  hints: 3, clicks: 0, hits: 0,
  totalFound: 0, totalTime: 0,
  unlocked: 0, best: [0, 0, 0, 0, 0],
  lastStars: 0, lastBonus: 0,
  penaltyFlash: 0, shake: 0, shakePanel: 0,
  muted: false, now: 0,
  cursor: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  accuracy() { return this.clicks ? this.hits / this.clicks : 1; },
  finalStars() {
    const avg = this.best.reduce((a, b) => a + b, 0) / LEVELS.length;
    return Math.max(1, Math.round(avg));
  },
};
const fx = new Effects();
let hoverId = null;
let overlayBtns = {};         // rects returned by the last overlay draw
let lastTickSecond = -1;

try {
  const saved = JSON.parse(localStorage.getItem('twinlight-atelier') || 'null');
  if (saved) { S.unlocked = saved.unlocked | 0; S.best = saved.best || S.best; }
} catch { /* private mode: progress simply will not persist */ }
function persist() {
  try {
    localStorage.setItem('twinlight-atelier',
      JSON.stringify({ unlocked: S.unlocked, best: S.best }));
  } catch { /* ignore */ }
}

function level() { return LEVELS[S.levelIndex]; }
function setStatus(msg) { if (statusEl) statusEl.textContent = msg; }
function statusLine() {
  const lv = level();
  setStatus(`Twinlight Atelier — ${S.screen}, level ${S.levelIndex + 1} ${lv.name}, ` +
    `${S.found.size} of ${lv.differences.length} found, ${lv.differences.length - S.found.size} remain, ` +
    `score ${S.score}, time ${Math.ceil(S.timeLeft)}s, hints ${S.hints}`);
}

function startLevel(i, keepScore = true) {
  S.levelIndex = i;
  S.found = new Set();
  S.foundAt = new Map();
  S.timeLeft = level().seconds;
  S.hints = 3;
  S.streak = 0;
  S.screen = 'playing';
  S.cursor = { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false };
  fx.hintGlow = null;
  if (!keepScore) {
    S.score = 0; S.clicks = 0; S.hits = 0;
    S.totalFound = 0; S.totalTime = 0; S.bestStreak = 0;
  }
  lastTickSecond = -1;
  statusLine();
}

function markAt(panel, lx, ly) {
  if (S.screen !== 'playing') return;
  const lv = level();
  S.clicks++;
  const origin = panel === 0 ? PANEL_L : PANEL_R;
  const hit = lv.differences.find(dg =>
    !S.found.has(dg.id) && Math.hypot(dg.x - lx, dg.y - ly) <= dg.r);
  if (hit) {
    S.found.add(hit.id);
    S.foundAt.set(hit.id, S.now);
    S.hits++; S.totalFound++;
    const gained = 100 + S.streak * 20;
    S.streak++;
    S.bestStreak = Math.max(S.bestStreak, S.streak);
    S.score += gained;
    fx.burst(PANEL_L.x + hit.x, PANEL_L.y + hit.y, lv.accent);
    fx.burst(PANEL_R.x + hit.x, PANEL_R.y + hit.y, lv.accent);
    fx.float(origin.x + hit.x, origin.y + hit.y - 44,
      S.streak >= 2 ? `+${gained}  streak ×${S.streak}` : `+${gained}`);
    sfx.found(S.streak - 1);
    if (S.found.size === lv.differences.length) finishLevel();
  } else {
    // clicking an already-found ring is forgiven; anywhere else costs time
    const already = lv.differences.some(dg =>
      S.found.has(dg.id) && Math.hypot(dg.x - lx, dg.y - ly) <= dg.r);
    if (already) { S.clicks--; return; }
    S.streak = 0;
    S.timeLeft = Math.max(0, S.timeLeft - 5);
    S.score = Math.max(0, S.score - 25);
    S.penaltyFlash = 1;
    S.shake = 0.32; S.shakePanel = panel;
    fx.cross(origin.x + lx, origin.y + ly, S.now);
    fx.float(origin.x + lx, origin.y + ly - 34, '−5s', '#ff8a96');
    sfx.wrong();
    if (S.timeLeft <= 0) timeUp();
  }
  statusLine();
}

function finishLevel() {
  S.lastBonus = Math.round(S.timeLeft) * 5;
  S.score += S.lastBonus;
  S.lastStars = starsFor(S.accuracy(), S.timeLeft / level().seconds);
  S.best[S.levelIndex] = Math.max(S.best[S.levelIndex], S.lastStars);
  S.unlocked = Math.max(S.unlocked, Math.min(LEVELS.length - 1, S.levelIndex + 1));
  persist();
  S.screen = 'levelwin';
  sfx.win();
  // confetti over both panels
  for (const p of [PANEL_L, PANEL_R])
    for (let i = 0; i < 4; i++)
      fx.burst(p.x + 90 + i * 140, p.y + 110 + (i % 2) * 150, level().accent);
  statusLine();
}

function timeUp() {
  S.screen = 'timeup';
  sfx.lose();
  statusLine();
}

function useHint() {
  if (S.screen !== 'playing' || S.hints <= 0) return;
  const remaining = level().differences.filter(dg => !S.found.has(dg.id));
  if (!remaining.length) return;
  const pick = remaining[Math.floor(Math.random() * remaining.length)];
  S.hints--;
  S.score = Math.max(0, S.score - 75);
  fx.hint(pick.x, pick.y, S.now);
  fx.float(PANEL_R.x + pick.x, PANEL_R.y + Math.max(40, pick.y - 96), 'hint −75', '#ffe9a8');
  sfx.hint();
  statusLine();
}

function togglePause() {
  if (S.screen === 'playing') S.screen = 'paused';
  else if (S.screen === 'paused') S.screen = 'playing';
  statusLine();
}

// ---------- rendering ----------
function drawPanel(panel, origin) {
  const lv = level();
  const shakeX = S.shake > 0 && S.shakePanel === panel
    ? Math.sin(S.now * 70) * 6 * (S.shake / 0.32) : 0;
  c.save();
  c.translate(shakeX, 0);
  drawPanelFrame(c, origin, panel === 0 ? 'ORIGINAL' : 'THE TWIN', lv.accent);
  c.save();
  c.beginPath(); c.roundRect(origin.x, origin.y, PANEL_W, PANEL_H, 10); c.clip();
  c.translate(origin.x, origin.y);
  const active = panel === 0 ? new Set() : new Set(lv.differences.map(dg => dg.id));
  PAINTERS[lv.id](c, active, S.now);
  c.restore();
  // hint glow + found markers ride above the paint, inside the frame
  c.save();
  c.beginPath(); c.roundRect(origin.x, origin.y, PANEL_W, PANEL_H, 10); c.clip();
  fx.drawHint(c, origin.x, origin.y, S.now);
  for (const dg of lv.differences) {
    if (!S.found.has(dg.id)) continue;
    const pop = Math.min(1, (S.now - (S.foundAt.get(dg.id) ?? 0)) / 0.38);
    fx.marker(c, origin.x + dg.x, origin.y + dg.y, pop, S.now);
  }
  c.restore();
  drawPanelChip(c, origin, panel === 0 ? 'ORIGINAL' : 'THE TWIN');
  c.restore();
}

function drawCursor() {
  if (!S.cursor.visible || S.screen !== 'playing') return;
  const origin = S.cursor.panel === 0 ? PANEL_L : PANEL_R;
  const x = origin.x + S.cursor.x, y = origin.y + S.cursor.y;
  const pulse = 17 + Math.sin(S.now * 5) * 2;
  c.save();
  c.strokeStyle = '#ffffff'; c.lineWidth = 2.6;
  c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 5;
  c.beginPath(); c.arc(x, y, pulse, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = '#ffd166';
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    c.beginPath();
    c.moveTo(x + dx * (pulse + 3), y + dy * (pulse + 3));
    c.lineTo(x + dx * (pulse + 13), y + dy * (pulse + 13));
    c.stroke();
  }
  c.beginPath(); c.arc(x, y, 2.6, 0, Math.PI * 2);
  c.fillStyle = '#ffd166'; c.fill();
  c.restore();
}

function draw() {
  drawBackdrop(c, level().accent);
  drawHeader(c, S);
  drawPanel(0, PANEL_L);
  drawPanel(1, PANEL_R);
  // centre medallion between the twins
  c.beginPath(); c.arc(640, 350, 21, 0, Math.PI * 2);
  c.fillStyle = '#221845'; c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 2.2; c.stroke();
  c.font = 'italic 800 19px Georgia, serif'; c.fillStyle = '#ffd166';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('vs', 640, 351);
  drawCursor();
  fx.draw(c, S.now);
  drawFooter(c, S, hoverId);
  overlayBtns = {};
  if (S.screen === 'title') drawTitle(c, S, hoverId);
  else if (S.screen === 'paused') overlayBtns = drawPaused(c, S, hoverId);
  else if (S.screen === 'levelwin') overlayBtns = { next: drawLevelWin(c, S, hoverId) };
  else if (S.screen === 'timeup') overlayBtns = drawTimeUp(c, S, hoverId);
  else if (S.screen === 'final') overlayBtns = { again: drawFinal(c, S, hoverId) };
}

// ---------- main loop ----------
let lastMs = performance.now();
function frame(ms) {
  const dt = Math.min(0.05, (ms - lastMs) / 1000);
  lastMs = ms;
  if (!shot) S.now += dt;               // screenshot poses freeze the clock
  if (S.screen === 'playing' && !shot) {
    S.timeLeft -= dt;
    S.totalTime += dt;
    const whole = Math.ceil(S.timeLeft);
    if (whole <= 10 && whole > 0 && whole !== lastTickSecond) {
      lastTickSecond = whole; sfx.tick();
    }
    if (S.timeLeft <= 0) { S.timeLeft = 0; timeUp(); }
  }
  S.penaltyFlash = Math.max(0, S.penaltyFlash - dt * 1.4);
  S.shake = Math.max(0, S.shake - dt);
  fx.update(shot ? 0 : dt);
  draw();
  requestAnimationFrame(frame);
}

// ---------- input ----------
function toCanvas(ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * VIEW_W / r.width,
    y: (ev.clientY - r.top) * VIEW_H / r.height,
  };
}
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function hitId(p) {
  if (S.screen === 'title') {
    if (inRect(p, TITLE_START)) return 'start';
    for (let i = 0; i < LEVELS.length; i++)
      if (inRect(p, levelCardRect(i))) return `level${i}`;
    return null;
  }
  for (const [id, r] of Object.entries(overlayBtns))
    if (r && inRect(p, r)) return id;
  for (const b of BUTTONS) if (inRect(p, b)) return b.id;
  return null;
}

canvas.addEventListener('pointermove', ev => { hoverId = hitId(toCanvas(ev)); });
canvas.addEventListener('pointerdown', ev => {
  sfx.unlock();
  const p = toCanvas(ev);
  const id = hitId(p);
  if (id) { activate(id); return; }
  if (S.screen !== 'playing') return;
  for (const [panel, origin] of [[0, PANEL_L], [1, PANEL_R]]) {
    if (p.x >= origin.x && p.x <= origin.x + PANEL_W &&
        p.y >= origin.y && p.y <= origin.y + PANEL_H) {
      S.cursor.visible = false;
      markAt(panel, p.x - origin.x, p.y - origin.y);
      return;
    }
  }
});

function activate(id) {
  sfx.click();
  if (id === 'start') startLevel(Math.min(S.unlocked, LEVELS.length - 1), false);
  else if (id.startsWith('level')) {
    const i = Number(id.slice(5));
    if (i <= S.unlocked) startLevel(i, false);
  }
  else if (id === 'hint') useHint();
  else if (id === 'pause' || id === 'resume') togglePause();
  else if (id === 'restart') startLevel(S.levelIndex, true);
  else if (id === 'sound') { S.muted = sfx.toggleMute(); statusLine(); }
  else if (id === 'menu') { S.screen = 'title'; statusLine(); }
  else if (id === 'retry') startLevel(S.levelIndex, true);
  else if (id === 'next') {
    if (S.levelIndex === LEVELS.length - 1) { S.screen = 'final'; statusLine(); }
    else startLevel(S.levelIndex + 1, true);
  }
  else if (id === 'again') { S.screen = 'title'; statusLine(); }
}

window.addEventListener('keydown', ev => {
  const k = ev.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) ev.preventDefault();
  sfx.unlock();
  if (k === 'm' || k === 'M') { S.muted = sfx.toggleMute(); statusLine(); return; }
  if (k === 'p' || k === 'P' || k === 'Escape') { togglePause(); return; }
  if (S.screen === 'title' && (k === 'Enter' || k === ' ')) { activate('start'); return; }
  if (S.screen === 'levelwin' && (k === 'Enter' || k === ' ')) { activate('next'); return; }
  if (S.screen === 'timeup' && (k === 'Enter' || k === ' ')) { activate('retry'); return; }
  if (S.screen !== 'playing') return;
  if (k === 'h' || k === 'H') { useHint(); return; }
  if (k === 'r' || k === 'R') { startLevel(S.levelIndex, true); return; }
  if (k === 'Tab') {
    ev.preventDefault();
    S.cursor.panel = 1 - S.cursor.panel;
    S.cursor.visible = true;
    return;
  }
  const step = ev.shiftKey ? 42 : 15;
  const cur = S.cursor;
  if (k.startsWith('Arrow')) {
    cur.visible = true;
    if (k === 'ArrowLeft') cur.x -= step;
    if (k === 'ArrowRight') cur.x += step;
    if (k === 'ArrowUp') cur.y -= step;
    if (k === 'ArrowDown') cur.y += step;
    // stepping off one picture's edge walks into its twin
    if (cur.x < 0 && cur.panel === 1) { cur.panel = 0; cur.x += PANEL_W; }
    if (cur.x > PANEL_W && cur.panel === 0) { cur.panel = 1; cur.x -= PANEL_W; }
    cur.x = Math.max(6, Math.min(PANEL_W - 6, cur.x));
    cur.y = Math.max(6, Math.min(PANEL_H - 6, cur.y));
  } else if (k === 'Enter' || k === ' ') {
    cur.visible = true;
    markAt(cur.panel, cur.x, cur.y);
  }
});

// ---------- deterministic screenshot poses ----------
function pose(levelIndex, foundIds, opts = {}) {
  startLevel(levelIndex, false);
  S.now = opts.at ?? 4.2;
  for (const id of foundIds) {
    S.found.add(id);
    S.foundAt.set(id, S.now - 2);       // markers settled, no pop mid-shot
    S.hits++; S.clicks++; S.totalFound++;
  }
  S.clicks += opts.misses ?? 1;
  S.score = opts.score ?? 640;
  S.streak = opts.streak ?? 2;
  S.bestStreak = Math.max(S.bestStreak, S.streak);
  S.timeLeft = level().seconds * (opts.timeFrac ?? 0.62);
  S.hints = opts.hints ?? 2;
  S.unlocked = LEVELS.length - 1;
  if (opts.hintOn) {
    const dg = level().differences.find(d2 => d2.id === opts.hintOn);
    if (dg) fx.hint(dg.x, dg.y, S.now - 0.8);
  }
  if (opts.screen) S.screen = opts.screen;
  statusLine();
}

if (shot === 'cover') {
  // Night Market mid-hunt: three ringed, four still hiding, clock draining.
  pose(2, ['lantern', 'cat', 'fruit'], { score: 1240, streak: 3, timeFrac: 0.58, at: 5.1 });
} else if (shot === 'play') {
  // Glasshouse with a hint glow burning over the orchid stand.
  pose(1, ['butterfly', 'can'], { score: 780, streak: 2, timeFrac: 0.74, hintOn: 'orchid', at: 3.6 });
} else if (shot === 'late') {
  // The reef, five of nine found, clock into the amber.
  pose(4, ['fish', 'turtle', 'jelly', 'starfish', 'gem'],
    { score: 2860, streak: 4, timeFrac: 0.34, hints: 1, at: 6.3 });
} else if (shot === 'win') {
  // Final gallery card over the completed reef.
  pose(4, LEVELS[4].differences.map(dg => dg.id),
    { score: 4720, streak: 5, timeFrac: 0.41, misses: 4, at: 7.0 });
  S.best = [3, 3, 2, 3, 3];
  S.totalFound = TOTAL_DIFFERENCES;
  S.hits = TOTAL_DIFFERENCES; S.clicks = TOTAL_DIFFERENCES + 4;
  S.totalTime = 512;
  S.screen = 'final';
  statusLine();
} else {
  startLevel(0, false);
  S.screen = 'title';
  statusLine();
}

// Harmless debug handle: lets a playtest read state and click true spots.
window.__game = {
  state: S,
  levels: LEVELS,
  panels: { left: PANEL_L, right: PANEL_R },
  startLevel, markAt, useHint,
};

requestAnimationFrame(frame);
