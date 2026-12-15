// hud.js — the frame around the twin pictures: header with the level name,
// score and the time-pressure bar; the counter pill that always says how
// many differences remain; the buttons; and the title / pause / win cards.
// Pure drawing from the state object main.js hands it, plus the button
// rectangles main.js hit-tests, so what you see is exactly what you click.

import { LEVELS, PANEL_W, PANEL_H } from './scenes.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PANEL_L = { x: 24, y: 104, w: PANEL_W, h: PANEL_H };
export const PANEL_R = { x: 660, y: 104, w: PANEL_W, h: PANEL_H };

export const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

export const BUTTONS = [
  { id: 'hint',    x: 858,  y: 632, w: 98, h: 46, label: 'Hint' },
  { id: 'pause',   x: 962,  y: 632, w: 98, h: 46, label: 'Pause' },
  { id: 'restart', x: 1066, y: 632, w: 98, h: 46, label: 'Restart' },
  { id: 'sound',   x: 1170, y: 632, w: 86, h: 46, label: 'Sound' },
];

function rrect(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function text(c, str, x, y, font, col, align = 'left') {
  c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(str, x, y);
}
export function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
export function starsFor(accuracy, timeFrac) {
  const score = accuracy * 0.65 + Math.min(1, timeFrac * 1.6) * 0.35;
  return score > 0.82 ? 3 : score > 0.58 ? 2 : 1;
}

export function drawBackdrop(c, accent) {
  const g = c.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#1b1533'); g.addColorStop(0.55, '#241a42'); g.addColorStop(1, '#150f2a');
  c.fillStyle = g; c.fillRect(0, 0, VIEW_W, VIEW_H);
  const glow = c.createRadialGradient(640, 330, 60, 640, 330, 720);
  glow.addColorStop(0, accent + '2e'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = glow; c.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function drawPanelFrame(c, p, label, accent) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 22; c.shadowOffsetY = 8;
  rrect(c, p.x - 7, p.y - 7, p.w + 14, p.h + 14, 16, '#0f0b22');
  c.restore();
  c.beginPath(); c.roundRect(p.x - 7, p.y - 7, p.w + 14, p.h + 14, 16);
  c.strokeStyle = accent; c.globalAlpha = 0.55; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
}

export function drawPanelChip(c, p, label) {
  // corner label chip: ORIGINAL / TWIN, drawn above the paint
  rrect(c, p.x + 12, p.y + 12, 104, 28, 14, 'rgba(15,11,34,0.72)');
  text(c, label, p.x + 64, p.y + 27, `700 14px ${FONT}`, '#ffe9c9', 'center');
}

export function drawHeader(c, S) {
  const level = LEVELS[S.levelIndex];
  text(c, 'T W I N L I G H T   A T E L I E R', 28, 26, `700 15px ${FONT}`, '#b9a8e8');
  text(c, level.name, 28, 60, `italic 700 34px ${SERIF}`, '#fff6e3');
  text(c, `Level ${S.levelIndex + 1} of ${LEVELS.length} · ${level.subtitle}`,
    30, 86, `500 15px ${FONT}`, '#cbbcf2');
  // score, top right
  text(c, 'SCORE', 1252, 24, `700 13px ${FONT}`, '#b9a8e8', 'right');
  text(c, S.score.toLocaleString('en-US'), 1252, 56, `800 36px ${FONT}`, '#ffd166', 'right');
  if (S.streak >= 2) {
    text(c, `streak ×${S.streak}  ·  next find +${100 + S.streak * 20}`,
      1252, 86, `700 15px ${FONT}`, '#ff9e6b', 'right');
  }
  // time-pressure bar, centre: drains and reddens as the clock runs down
  const frac = Math.max(0, S.timeLeft / level.seconds);
  const bx = 452, bw = 376, by = 40;
  text(c, fmtTime(S.timeLeft), 640, 20, `800 24px ${FONT}`,
    frac < 0.22 ? '#ff6b7a' : '#fff6e3', 'center');
  rrect(c, bx, by, bw, 17, 9, 'rgba(255,255,255,0.14)');
  const hue = frac < 0.22 ? '#ff4b5c' : frac < 0.45 ? '#ffb35c' : '#7fe0a8';
  if (frac > 0.005) {
    const pulse = frac < 0.22 ? 0.75 + 0.25 * Math.sin(S.now * 9) : 1;
    c.globalAlpha = pulse;
    rrect(c, bx, by, Math.max(17, bw * frac), 17, 9, hue);
    c.globalAlpha = 1;
  }
  c.beginPath(); c.roundRect(bx, by, bw, 17, 9);
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.6; c.stroke();
  text(c, frac < 0.22 ? 'time is nearly gone' : 'time remaining', 640, 74,
    `600 14px ${FONT}`, frac < 0.22 ? '#ff8a96' : '#b9a8e8', 'center');
  // penalty flash under the clock
  if (S.penaltyFlash > 0) {
    c.globalAlpha = Math.min(1, S.penaltyFlash);
    text(c, '−5s', 700, 20, `800 22px ${FONT}`, '#ff6b7a', 'left');
    c.globalAlpha = 1;
  }
}

export function drawFooter(c, S, hoverId) {
  const level = LEVELS[S.levelIndex];
  const total = level.differences.length;
  const found = S.found.size;
  const remain = total - found;
  // progress dots per difference, left
  text(c, 'DIFFERENCES', 28, 632, `700 13px ${FONT}`, '#b9a8e8');
  for (let i = 0; i < total; i++) {
    const x = 40 + i * 34, y = 664;
    c.beginPath(); c.arc(x, y, 11, 0, Math.PI * 2);
    if (i < found) { c.fillStyle = '#ffd166'; c.fill(); }
    c.strokeStyle = i < found ? '#fff3c9' : 'rgba(255,255,255,0.4)';
    c.lineWidth = 2; c.stroke();
    if (i < found) {
      c.beginPath(); c.moveTo(x - 4.5, y); c.lineTo(x - 1, y + 4); c.lineTo(x + 5.5, y - 4);
      c.strokeStyle = '#5c3d00'; c.lineWidth = 2.6; c.lineCap = 'round'; c.stroke();
    }
  }
  // the counter pill — the number the whole game is about
  const label = remain === 0
    ? `All ${total} found — picture complete!`
    : `${found} of ${total} found  ·  ${remain} remain`;
  rrect(c, 430, 620, 412, 62, 31, 'rgba(255,209,102,0.14)');
  c.beginPath(); c.roundRect(430, 620, 412, 62, 31);
  c.strokeStyle = '#ffd166'; c.lineWidth = 2.4; c.stroke();
  text(c, label, 636, 652, `800 27px ${FONT}`, '#ffe9a8', 'center');
  // buttons
  for (const b of BUTTONS) {
    let label2 = b.label;
    let dim = false;
    if (b.id === 'hint') { label2 = `Hint · ${S.hints}`; dim = S.hints <= 0; }
    if (b.id === 'pause') label2 = S.screen === 'paused' ? 'Resume' : 'Pause';
    if (b.id === 'sound') label2 = S.muted ? 'Muted' : 'Sound';
    const hover = hoverId === b.id && !dim;
    rrect(c, b.x, b.y, b.w, b.h, 12, hover ? 'rgba(255,209,102,0.30)' : 'rgba(255,255,255,0.09)');
    c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 12);
    c.strokeStyle = hover ? '#ffd166' : 'rgba(255,255,255,0.35)'; c.lineWidth = 1.8; c.stroke();
    text(c, label2, b.x + b.w / 2, b.y + b.h / 2 + 1, `700 17px ${FONT}`,
      dim ? 'rgba(255,255,255,0.35)' : '#fff6e3', 'center');
  }
  text(c, 'click either picture · H hint · P pause · R restart · arrows + Enter',
    28, 702, `500 13.5px ${FONT}`, 'rgba(203,188,242,0.75)');
}

// ---------- overlay cards ----------
function dim(c, alpha = 0.62) { c.fillStyle = `rgba(10,7,26,${alpha})`; c.fillRect(0, 0, VIEW_W, VIEW_H); }
function card(c, x, y, w, h, accent) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 34; c.shadowOffsetY = 12;
  rrect(c, x, y, w, h, 22, '#221845');
  c.restore();
  c.beginPath(); c.roundRect(x, y, w, h, 22);
  c.strokeStyle = accent; c.lineWidth = 2.4; c.stroke();
}
export function bigButton(c, r, label, accent, hover) {
  rrect(c, r.x, r.y, r.w, r.h, 14, hover ? accent : 'rgba(255,209,102,0.18)');
  c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 14);
  c.strokeStyle = accent; c.lineWidth = 2.2; c.stroke();
  text(c, label, r.x + r.w / 2, r.y + r.h / 2 + 1, `800 20px ${FONT}`,
    hover ? '#241a08' : '#ffe9a8', 'center');
}

export const TITLE_START = { x: 520, y: 556, w: 240, h: 56 };
export function levelCardRect(i) { return { x: 190 + i * 184, y: 402, w: 168, h: 118 }; }

export function drawTitle(c, S, hoverId) {
  dim(c, 0.55);
  card(c, 150, 66, 980, 588, '#ffd166');
  text(c, 'TWINLIGHT ATELIER', 640, 128, `italic 800 58px ${SERIF}`, '#fff6e3', 'center');
  text(c, 'a spot-the-difference gallery in five pictures', 640, 172,
    `italic 500 21px ${SERIF}`, '#cbbcf2', 'center');
  const lines = [
    'Two near-identical pictures hang side by side — but the twin has been tampered with.',
    'Click a difference in either picture to ring it in gold. Find them all before the clock drains.',
    'Wrong clicks cost 5 seconds. Streaks pay bonus points. Three hints per picture (H) — each costs 75.',
    'Keyboard: arrows move the crosshair, Enter marks, Tab switches picture, P pauses, M mutes.',
  ];
  lines.forEach((ln, i) => text(c, ln, 640, 216 + i * 30, `500 17.5px ${FONT}`, '#e8defc', 'center'));
  text(c, 'CHOOSE A PICTURE', 640, 356, `700 15px ${FONT}`, '#b9a8e8', 'center');
  LEVELS.forEach((lv, i) => {
    const r = levelCardRect(i);
    const locked = i > S.unlocked;
    const hover = hoverId === `level${i}` && !locked;
    rrect(c, r.x, r.y, r.w, r.h, 14, hover ? 'rgba(255,209,102,0.25)' : 'rgba(255,255,255,0.07)');
    c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 14);
    c.strokeStyle = locked ? 'rgba(255,255,255,0.18)' : lv.accent; c.lineWidth = 2; c.stroke();
    text(c, `${i + 1}`, r.x + r.w / 2, r.y + 30, `italic 800 30px ${SERIF}`,
      locked ? 'rgba(255,255,255,0.35)' : lv.accent, 'center');
    const words = lv.name.split(' ');
    const half = Math.ceil(words.length / 2);
    text(c, words.slice(0, half).join(' '), r.x + r.w / 2, r.y + 62,
      `700 15.5px ${FONT}`, locked ? 'rgba(255,255,255,0.4)' : '#fff6e3', 'center');
    text(c, words.slice(half).join(' '), r.x + r.w / 2, r.y + 82,
      `700 15.5px ${FONT}`, locked ? 'rgba(255,255,255,0.4)' : '#fff6e3', 'center');
    text(c, locked ? 'locked' : `${lv.differences.length} differences`,
      r.x + r.w / 2, r.y + 104, `600 13.5px ${FONT}`, '#b9a8e8', 'center');
    if (S.best[i]) text(c, '★'.repeat(S.best[i]), r.x + r.w / 2, r.y + 14,
      `700 13px ${FONT}`, '#ffd166', 'center');
  });
  bigButton(c, TITLE_START, 'Begin the hunt', '#ffd166', hoverId === 'start');
}

export const CARD_BTN = { x: 520, y: 0, w: 240, h: 54 }; // y set per card
export const CARD_BTN2 = { x: 520, y: 0, w: 240, h: 48 };

function starRow(c, cx, y, n, size = 30) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2 + 14);
    c.save(); c.translate(x, y); c.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? size * 0.45 : size;
      k ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
    c.fillStyle = i < n ? '#ffd166' : 'rgba(255,255,255,0.16)'; c.fill();
    c.strokeStyle = i < n ? '#fff3c9' : 'rgba(255,255,255,0.3)'; c.lineWidth = 2; c.stroke();
    c.restore();
  }
}

export function drawLevelWin(c, S, hoverId) {
  const level = LEVELS[S.levelIndex];
  dim(c, 0.5);
  const labels = level.differences.map(d => d.label);
  const h = 330 + labels.length * 27;
  const y = (VIEW_H - h) / 2;
  card(c, 340, y, 600, h, level.accent);
  text(c, 'Picture complete', 640, y + 52, `italic 800 42px ${SERIF}`, '#fff6e3', 'center');
  text(c, `${level.name} · all ${labels.length} differences found`, 640, y + 90,
    `600 17px ${FONT}`, '#cbbcf2', 'center');
  starRow(c, 640, y + 138, S.lastStars);
  text(c, `score ${S.score.toLocaleString('en-US')}   ·   time bonus +${S.lastBonus}   ·   accuracy ${Math.round(S.accuracy() * 100)}%`,
    640, y + 186, `700 18px ${FONT}`, '#ffd166', 'center');
  text(c, 'WHAT WAS HIDING', 640, y + 222, `700 13px ${FONT}`, '#b9a8e8', 'center');
  labels.forEach((lb, i) =>
    text(c, `·  ${lb}`, 640, y + 250 + i * 27, `500 16.5px ${FONT}`, '#e8defc', 'center'));
  const last = S.levelIndex === LEVELS.length - 1;
  const btn = { ...CARD_BTN, y: y + h - 76 };
  bigButton(c, btn, last ? 'See the gallery' : 'Next picture', '#ffd166', hoverId === 'next');
  return btn;
}

export function drawFinal(c, S, hoverId) {
  dim(c, 0.52);
  card(c, 320, 96, 640, 528, '#ffd166');
  text(c, 'The gallery is yours', 640, 164, `italic 800 46px ${SERIF}`, '#fff6e3', 'center');
  text(c, 'every twin restored, every secret ringed in gold', 640, 206,
    `italic 500 19px ${SERIF}`, '#cbbcf2', 'center');
  starRow(c, 640, 262, S.finalStars(), 36);
  const rows = [
    ['Final score', S.score.toLocaleString('en-US')],
    ['Differences found', `${S.totalFound} of 35`],
    ['Accuracy', `${Math.round(S.accuracy() * 100)}%`],
    ['Best streak', `×${S.bestStreak}`],
    ['Time on the hunt', fmtTime(S.totalTime)],
  ];
  rows.forEach(([k, v], i) => {
    text(c, k, 470, 330 + i * 42, `600 19px ${FONT}`, '#cbbcf2', 'left');
    text(c, v, 810, 330 + i * 42, `800 21px ${FONT}`, '#ffd166', 'right');
  });
  const btn = { ...CARD_BTN, y: 548 };
  bigButton(c, btn, 'Hunt again', '#ffd166', hoverId === 'again');
  return btn;
}

export function drawPaused(c, S, hoverId) {
  dim(c, 0.6);
  card(c, 440, 230, 400, 260, '#b9a8e8');
  text(c, 'Paused', 640, 292, `italic 800 42px ${SERIF}`, '#fff6e3', 'center');
  text(c, 'the twins are holding still for you', 640, 334, `500 16px ${FONT}`, '#cbbcf2', 'center');
  const b1 = { x: 520, y: 362, w: 240, h: 52 };
  const b2 = { x: 520, y: 426, w: 240, h: 46 };
  bigButton(c, b1, 'Resume', '#ffd166', hoverId === 'resume');
  bigButton(c, b2, 'Gallery menu', '#b9a8e8', hoverId === 'menu');
  return { b1, b2 };
}

export function drawTimeUp(c, S, hoverId) {
  const level = LEVELS[S.levelIndex];
  const remain = level.differences.length - S.found.size;
  dim(c, 0.58);
  card(c, 390, 216, 500, 288, '#ff6b7a');
  text(c, 'Out of time', 640, 280, `italic 800 42px ${SERIF}`, '#fff6e3', 'center');
  text(c, `${remain} difference${remain === 1 ? '' : 's'} still hiding in ${level.name}.`,
    640, 324, `600 17px ${FONT}`, '#e8defc', 'center');
  text(c, 'The twin keeps its secrets — this time.', 640, 352, `500 15.5px ${FONT}`, '#cbbcf2', 'center');
  const b1 = { x: 520, y: 382, w: 240, h: 52 };
  const b2 = { x: 520, y: 444, w: 240, h: 46 };
  bigButton(c, b1, 'Try again', '#ffd166', hoverId === 'retry');
  bigButton(c, b2, 'Gallery menu', '#b9a8e8', hoverId === 'menu');
  return { b1, b2 };
}
