// Vesperine rendering: one 1280x720 canvas, everything drawn in code —
// the night train, its passengers, the cards and the route map.
// Hitboxes are rebuilt every frame; input.js acts on them.

import { CARDS, RELICS, POTIONS, EVENTS } from './data.js';
import { cardName, cardText, intentText, reachable } from './engine.js';
import { isMuted } from './audio.js';

export const W = 1280, H = 720;
export let hitboxes = [];
const RARITY = { starter: '#8d99ae', common: '#c9ced6', uncommon: '#4cc9f0', rare: '#ffd166' };
const TYPEC = { attack: '#e63946', skill: '#2a9d8f', power: '#9b5de5' };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, size = 16, colour = '#f1faee', align = 'left', weight = 600, font = 'Georgia, serif') {
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, lh, size, colour, align = 'center') {
  ctx.font = '600 ' + size + 'px Georgia, serif';
  const words = s.split(' '); const lines = []; let line = '';
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lh, size, colour, align));
  return lines.length;
}
function grad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

// --- small drawn icons (no emoji fonts, no image files) ---------------
export function icon(ctx, kind, x, y, s, colour = '#ffd166') {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = colour; ctx.fillStyle = colour;
  ctx.lineWidth = Math.max(2, s * 0.09); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const u = s / 2;
  switch (kind) {
    case 'flame': case 'furnace': case 'flare': case 'ash':
      ctx.beginPath(); ctx.moveTo(0, -u);
      ctx.bezierCurveTo(u * 0.8, -u * 0.2, u * 0.6, u * 0.7, 0, u);
      ctx.bezierCurveTo(-u * 0.6, u * 0.7, -u * 0.8, -u * 0.2, 0, -u); ctx.fill();
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(0, u * 0.35, u * 0.32, 0, 7); ctx.fill(); break;
    case 'shield': case 'plate': case 'cloak':
      ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(u * 0.8, -u * 0.6);
      ctx.lineTo(u * 0.8, u * 0.2); ctx.quadraticCurveTo(u * 0.8, u * 0.8, 0, u);
      ctx.quadraticCurveTo(-u * 0.8, u * 0.8, -u * 0.8, u * 0.2);
      ctx.lineTo(-u * 0.8, -u * 0.6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(0, u); ctx.stroke(); break;
    case 'sword': case 'shovel':
      ctx.beginPath(); ctx.moveTo(u * 0.7, -u); ctx.lineTo(-u * 0.2, u * 0.1);
      ctx.lineTo(-u * 0.55, u * 0.55); ctx.lineTo(u * 0.1, u * 0.35); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-u * 0.35, u * 0.35); ctx.lineTo(-u * 0.85, u * 0.85); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 0.75, u * 0.45); ctx.lineTo(-u * 0.45, u * 0.75); ctx.stroke(); break;
    case 'heart':
      ctx.beginPath(); ctx.moveTo(0, u * 0.85);
      ctx.bezierCurveTo(-u * 1.1, u * 0.1, -u * 0.7, -u, 0, -u * 0.35);
      ctx.bezierCurveTo(u * 0.7, -u, u * 1.1, u * 0.1, 0, u * 0.85); ctx.fill(); break;
    case 'eye':
      ctx.beginPath(); ctx.ellipse(0, 0, u, u * 0.55, 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.32, 0, 7); ctx.fill(); break;
    case 'bell':
      ctx.beginPath(); ctx.moveTo(-u * 0.7, u * 0.6); ctx.quadraticCurveTo(-u * 0.7, -u * 0.7, 0, -u * 0.8);
      ctx.quadraticCurveTo(u * 0.7, -u * 0.7, u * 0.7, u * 0.6); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, u * 0.85, u * 0.22, 0, 7); ctx.fill(); break;
    case 'key':
      ctx.beginPath(); ctx.arc(-u * 0.4, 0, u * 0.45, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(u, 0); ctx.moveTo(u * 0.7, 0); ctx.lineTo(u * 0.7, u * 0.45);
      ctx.moveTo(u, 0); ctx.lineTo(u, u * 0.55); ctx.stroke(); break;
    case 'ticket': case 'paper':
      rr(ctx, -u, -u * 0.6, s, s * 0.62, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(u * 0.35, -u * 0.6); ctx.lineTo(u * 0.35, u * 0.62); ctx.stroke(); ctx.setLineDash([]); break;
    case 'moon': case 'candle':
      ctx.beginPath(); ctx.arc(0, 0, u * 0.85, 0.6, 5.6); ctx.quadraticCurveTo(u * 0.25, 0, u * 0.62, -u * 0.62);
      ctx.closePath(); ctx.fill(); break;
    case 'train':
      rr(ctx, -u, -u * 0.55, s, s * 0.75, 6); ctx.fill();
      ctx.fillStyle = '#1b263b'; for (let i = -1; i <= 1; i++) ctx.fillRect(i * u * 0.6 - u * 0.18, -u * 0.35, u * 0.36, u * 0.4);
      ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(-u * 0.55, u * 0.75, u * 0.22, 0, 7); ctx.arc(u * 0.55, u * 0.75, u * 0.22, 0, 7); ctx.fill(); break;
    case 'ghost':
      ctx.beginPath(); ctx.moveTo(-u * 0.75, u);
      ctx.lineTo(-u * 0.75, -u * 0.2); ctx.quadraticCurveTo(-u * 0.75, -u, 0, -u);
      ctx.quadraticCurveTo(u * 0.75, -u, u * 0.75, -u * 0.2); ctx.lineTo(u * 0.75, u);
      ctx.lineTo(u * 0.38, u * 0.65); ctx.lineTo(0, u); ctx.lineTo(-u * 0.38, u * 0.65); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1b263b'; ctx.beginPath(); ctx.arc(-u * 0.3, -u * 0.25, u * 0.13, 0, 7); ctx.arc(u * 0.3, -u * 0.25, u * 0.13, 0, 7); ctx.fill(); break;
    case 'flask':
      ctx.beginPath(); ctx.moveTo(-u * 0.25, -u); ctx.lineTo(u * 0.25, -u); ctx.lineTo(u * 0.25, -u * 0.3);
      ctx.lineTo(u * 0.8, u * 0.8); ctx.quadraticCurveTo(u * 0.85, u, u * 0.55, u);
      ctx.lineTo(-u * 0.55, u); ctx.quadraticCurveTo(-u * 0.85, u, -u * 0.8, u * 0.8);
      ctx.lineTo(-u * 0.25, -u * 0.3); ctx.closePath(); ctx.fill(); break;
    case 'chain': case 'track': case 'switch':
      ctx.beginPath(); ctx.arc(-u * 0.4, 0, u * 0.45, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(u * 0.4, 0, u * 0.45, 0, 7); ctx.stroke(); break;
    case 'steam': case 'soot':
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * u * 0.55, u * 0.8);
        ctx.bezierCurveTo(i * u * 0.55 - u * 0.4, u * 0.2, i * u * 0.55 + u * 0.4, -u * 0.2, i * u * 0.55, -u * 0.85); ctx.stroke();
      } break;
    case 'lantern':
      rr(ctx, -u * 0.55, -u * 0.7, s * 0.55, s * 0.85, 8); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -u * 0.7); ctx.lineTo(0, -u); ctx.stroke(); break;
    case 'gauge': case 'watch': case 'gear':
      ctx.beginPath(); ctx.arc(0, 0, u * 0.85, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(u * 0.5, -u * 0.45); ctx.moveTo(0, 0); ctx.lineTo(-u * 0.15, -u * 0.65); ctx.stroke(); break;
    case 'bag': case 'shoe':
      rr(ctx, -u * 0.85, -u * 0.35, s * 0.85, s * 0.7, 6); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -u * 0.35, u * 0.4, Math.PI, 0); ctx.stroke(); break;
    case 'stone': case 'crash': case 'rivet':
      ctx.beginPath(); ctx.moveTo(-u * 0.7, u); ctx.lineTo(-u * 0.7, -u * 0.5);
      ctx.quadraticCurveTo(0, -u * 1.05, u * 0.7, -u * 0.5); ctx.lineTo(u * 0.7, u); ctx.closePath(); ctx.fill(); break;
    case 'whistle':
      rr(ctx, -u, -u * 0.25, s * 0.8, s * 0.42, 8); ctx.fill();
      ctx.beginPath(); ctx.arc(u * 0.55, u * 0.1, u * 0.42, 0, 7); ctx.fill(); break;
    default:
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * (Math.PI * 4 / 5);
        const px = Math.cos(a) * u, py = Math.sin(a) * u;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// --- background: the night train --------------------------------------
function stars(ctx, t, n = 90) {
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < n; i++) {
    const x = (i * 173.3) % W, y = (i * 97.7) % 330;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t / 900 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
  }
  ctx.globalAlpha = 1;
}
function moonAndHills(ctx, t) {
  const g = ctx.createRadialGradient(1090, 96, 10, 1090, 96, 150);
  g.addColorStop(0, 'rgba(255,243,176,.55)'); g.addColorStop(1, 'rgba(255,243,176,0)');
  ctx.fillStyle = g; ctx.fillRect(900, 0, 380, 300);
  ctx.fillStyle = '#fdf0c0'; ctx.beginPath(); ctx.arc(1090, 96, 42, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(210,190,140,.35)';
  ctx.beginPath(); ctx.arc(1072, 84, 8, 0, 7); ctx.arc(1106, 112, 6, 0, 7); ctx.arc(1098, 78, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#14213d';
  ctx.beginPath(); ctx.moveTo(0, 430);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 400 + Math.sin(x / 170 + 2) * 34);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  ctx.fillStyle = '#0d1526';
  ctx.beginPath(); ctx.moveTo(0, 510);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 486 + Math.cos(x / 210) * 22);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  // pines
  ctx.fillStyle = '#0a1120';
  for (let i = 0; i < 26; i++) {
    const x = (i * 211) % W, base = 512 + (i * 37) % 60, hgt = 46 + (i * 29) % 50;
    ctx.beginPath(); ctx.moveTo(x, base - hgt); ctx.lineTo(x - 13, base); ctx.lineTo(x + 13, base); ctx.fill();
  }
}
function trainExterior(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, '#0b1026'], [0.55, '#1b2a4a'], [1, '#0d1526']]);
  ctx.fillRect(0, 0, W, H);
  stars(ctx, t); moonAndHills(ctx, t);
  // track
  ctx.fillStyle = '#070d1a'; ctx.fillRect(0, 600, W, 120);
  ctx.strokeStyle = '#5a6b8a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 618); ctx.lineTo(W, 618); ctx.moveTo(0, 642); ctx.lineTo(W, 642); ctx.stroke();
  ctx.fillStyle = '#23304d';
  for (let x = 6; x < W; x += 46) ctx.fillRect(x, 612, 26, 36);
  // locomotive + cars
  const bob = Math.sin(t / 300) * 1.5;
  const car = (x, w, label) => {
    ctx.fillStyle = grad(ctx, x, 430, 0, 180, [[0, '#3a2b4f'], [0.5, '#2a1f3d'], [1, '#1a1329']]);
    rr(ctx, x, 438 + bob, w, 150, 14); ctx.fill();
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2; rr(ctx, x, 438 + bob, w, 150, 14); ctx.stroke();
    ctx.fillStyle = '#241a36'; rr(ctx, x - 6, 420 + bob, w + 12, 30, 12); ctx.fill();
    for (let i = 0; i < Math.floor(w / 62); i++) {
      const wx = x + 24 + i * 62;
      const lit = (i * 7 + x) % 5 !== 0;
      ctx.fillStyle = lit ? grad(ctx, wx, 470, 0, 64, [[0, '#ffe8a3'], [1, '#f4a259']]) : '#16213c';
      rr(ctx, wx, 472 + bob, 42, 62, 18); ctx.fill();
      ctx.strokeStyle = '#0d0a18'; ctx.stroke();
      if (lit && i % 2 === 0) { // passenger silhouette
        ctx.fillStyle = 'rgba(40,25,50,.85)';
        ctx.beginPath(); ctx.arc(wx + 21, 502 + bob, 10, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(wx + 21, 532 + bob, 15, 12, 0, 0, 7); ctx.fill();
      }
    }
    if (label) text(ctx, label, x + w / 2, 566 + bob, 15, '#e9c46a', 'center', 700);
    ctx.fillStyle = '#0a0f1e';
    for (const wx of [x + 44, x + w - 44]) { ctx.beginPath(); ctx.arc(wx, 606, 24, 0, 7); ctx.fill(); ctx.strokeStyle = '#5a6b8a'; ctx.stroke(); }
  };
  car(700, 470, 'VESPERINE');
  car(360, 320, '');
  // engine
  ctx.fillStyle = grad(ctx, 40, 400, 0, 200, [[0, '#2f3e5c'], [1, '#141d33']]);
  rr(ctx, 56, 470 + bob, 290, 118, 16); ctx.fill();
  ctx.strokeStyle = '#c9a227'; rr(ctx, 56, 470 + bob, 290, 118, 16); ctx.stroke();
  rr(ctx, 250, 392 + bob, 92, 96, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffe8a3'; rr(ctx, 268, 410 + bob, 56, 46, 8); ctx.fill();
  ctx.fillStyle = '#1a1329'; ctx.fillRect(96, 408 + bob, 34, 66);
  ctx.beginPath(); ctx.moveTo(84, 408 + bob); ctx.lineTo(142, 408 + bob); ctx.lineTo(128, 384 + bob); ctx.lineTo(98, 384 + bob); ctx.fill();
  const hg = ctx.createRadialGradient(52, 522, 4, 52, 522, 90);
  hg.addColorStop(0, 'rgba(255,232,163,.95)'); hg.addColorStop(1, 'rgba(255,232,163,0)');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(52, 522, 90, 0, 7); ctx.fill();
  ctx.fillStyle = '#0a0f1e';
  for (const wx of [110, 200, 292]) { ctx.beginPath(); ctx.arc(wx, 606, 30, 0, 7); ctx.fill(); ctx.strokeStyle = '#7a8db0'; ctx.lineWidth = 3; ctx.stroke(); }
  // steam
  ctx.fillStyle = 'rgba(220,230,255,.20)';
  for (let i = 0; i < 9; i++) {
    const p = ((t / 1400) + i / 9) % 1;
    ctx.beginPath();
    ctx.arc(112 - p * 130, 372 - p * 120, 16 + p * 44, 0, 7); ctx.fill();
  }
}
function carInterior(ctx, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, '#241a36'], [0.6, '#2e2145'], [1, '#17102a']]);
  ctx.fillRect(0, 0, W, H);
  // arched windows with night rushing past
  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 250;
    ctx.save();
    rr(ctx, x, 84, 168, 250, 80); ctx.clip();
    ctx.fillStyle = grad(ctx, x, 84, 0, 250, [[0, '#0b1026'], [1, '#274067']]);
    ctx.fillRect(x, 84, 168, 250);
    ctx.fillStyle = '#fdf0c0'; ctx.beginPath(); ctx.arc(x + 122, 140, 24, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let sIdx = 0; sIdx < 22; sIdx++) ctx.fillRect(x + ((sIdx * 53 + i * 31) % 160), 96 + ((sIdx * 37) % 150), 1.8, 1.8);
    ctx.fillStyle = '#0d1526';
    const off = (t / 6 + i * 90) % 240;
    for (let px = -240; px < 240; px += 60) {
      const tx = x + px + 240 - off;
      ctx.beginPath(); ctx.moveTo(tx, 250); ctx.lineTo(tx - 16, 334); ctx.lineTo(tx + 16, 334); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 5; rr(ctx, x, 84, 168, 250, 80); ctx.stroke();
    ctx.strokeStyle = 'rgba(201,162,39,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 84, 84); ctx.lineTo(x + 84, 334); ctx.stroke();
  }
  // wall panels, lamps, floor
  ctx.fillStyle = 'rgba(201,162,39,.16)'; ctx.fillRect(0, 352, W, 4);
  for (let i = 0; i < 4; i++) {
    const x = 215 + i * 250;
    const sway = Math.sin(t / 700 + i * 1.7) * 6;
    ctx.strokeStyle = '#0d0a18'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x + sway, 104); ctx.stroke();
    const g = ctx.createRadialGradient(x + sway, 118, 4, x + sway, 118, 92);
    g.addColorStop(0, 'rgba(255,214,130,.8)'); g.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + sway, 118, 92, 0, 7); ctx.fill();
    icon(ctx, 'lantern', x + sway, 118, 34, '#ffd98a');
  }
  ctx.fillStyle = grad(ctx, 0, 470, 0, 250, [[0, '#3a2748'], [1, '#1c1230']]);
  ctx.fillRect(0, 470, W, 250);
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(i * 100 - 60, 720); ctx.lineTo(340 + i * 52, 470); ctx.stroke(); }
  ctx.fillStyle = 'rgba(233,196,106,.10)'; ctx.fillRect(0, 470, W, 6);
  // seats silhouettes
  ctx.fillStyle = 'rgba(20,12,34,.75)';
  for (const x of [30, 1090]) {
    rr(ctx, x, 392, 160, 130, 22); ctx.fill();
    rr(ctx, x + 12, 356, 136, 70, 20); ctx.fill();
  }
}

// --- figures ------------------------------------------------------------
function figure(ctx, x, y, scale, opts) {
  const { hue = 265, kind = 'shade', flash = 0, t = 0, player = false } = opts;
  const bob = Math.sin(t / 600 + x) * 4;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(scale, scale);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.beginPath(); ctx.ellipse(0, 118 - bob, 74, 16, 0, 0, 7); ctx.fill();
  const body = flash > 0.4 ? 'hsl(' + hue + ',60%,62%)' : 'hsl(' + hue + ',38%,' + (player ? 30 : 24) + '%)';
  const dark = 'hsl(' + hue + ',45%,14%)';
  const glow = 'hsl(' + hue + ',90%,72%)';
  // coat / robe
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-34, -52); ctx.quadraticCurveTo(0, -70, 34, -52);
  ctx.lineTo(56, 112); ctx.quadraticCurveTo(0, 126, -56, 112); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = glow; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.moveTo(-14, -58); ctx.lineTo(0, 30); ctx.lineTo(14, -58);
  ctx.quadraticCurveTo(0, -48, -14, -58); ctx.fill();
  // buttons / trim
  ctx.fillStyle = '#e9c46a';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-20, -30 + i * 30, 3.4, 0, 7); ctx.arc(20, -30 + i * 30, 3.4, 0, 7); ctx.fill(); }
  // arms
  ctx.strokeStyle = body; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-32, -44); ctx.quadraticCurveTo(-70, 6, -58, 52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(32, -44); ctx.quadraticCurveTo(70, 6, 58, 52); ctx.stroke();
  // head
  ctx.fillStyle = '#e8dcc8';
  ctx.beginPath(); ctx.arc(0, -84, 27, 0, 7); ctx.fill();
  // eyes: hollow glow
  ctx.fillStyle = player ? '#2b2118' : glow;
  ctx.beginPath(); ctx.arc(-10, -86, player ? 3 : 4.6, 0, 7); ctx.arc(10, -86, player ? 3 : 4.6, 0, 7); ctx.fill();
  if (!player) { ctx.strokeStyle = 'rgba(20,12,34,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -68, 7, 0.2, Math.PI - 0.2); ctx.stroke(); }
  // hats by kind
  ctx.fillStyle = dark;
  if (kind === 'boss' || kind === 'inspector' || kind === 'porter') {
    ctx.fillRect(-34, -118, 68, 10);
    rr(ctx, -24, -152, 48, 38, 6); ctx.fill();
    ctx.fillStyle = '#e9c46a'; ctx.fillRect(-24, -124, 48, 6);
    icon(ctx, 'ticket', 0, -136, 20, '#ffe8a3');
  } else if (kind === 'widow') {
    ctx.beginPath(); ctx.ellipse(0, -104, 40, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(20,12,34,.55)';
    ctx.beginPath(); ctx.moveTo(-36, -104); ctx.lineTo(36, -104); ctx.lineTo(28, -40); ctx.lineTo(-28, -40); ctx.fill();
  } else if (kind === 'imp' || kind === 'golem') {
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.moveTo(-24, -102); ctx.lineTo(-38, -138); ctx.lineTo(-8, -112); ctx.fill();
    ctx.beginPath(); ctx.moveTo(24, -102); ctx.lineTo(38, -138); ctx.lineTo(8, -112); ctx.fill();
  } else if (kind === 'engineer' || player) {
    ctx.beginPath(); ctx.arc(0, -96, 30, Math.PI, 0); ctx.fill();
    ctx.fillRect(-38, -100, 76, 8);
    ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.arc(0, -112, 6, 0, 7); ctx.fill();
  } else if (kind === 'choir') {
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath(); ctx.arc(0, -128, 20, 0, 7); ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 4; ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, -98, 29, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  }
  if (player) {
    // shovel + lantern
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(58, 52); ctx.lineTo(96, -30); ctx.stroke();
    ctx.fillStyle = '#9aa5b1';
    ctx.beginPath(); ctx.moveTo(96, -30); ctx.lineTo(122, -58); ctx.lineTo(104, -76); ctx.lineTo(82, -44); ctx.fill();
    const g = ctx.createRadialGradient(-62, 66, 4, -62, 66, 80);
    g.addColorStop(0, 'rgba(140,255,190,.75)'); g.addColorStop(1, 'rgba(140,255,190,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-62, 66, 80, 0, 7); ctx.fill();
    icon(ctx, 'lantern', -62, 66, 40, '#a7f3c9');
  }
  if (kind === 'boss') {
    ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(58, 52); ctx.lineTo(92, -70); ctx.stroke();
    icon(ctx, 'key', 98, -88, 44, '#ffd166');
  }
  ctx.restore();
}

// --- cards ---------------------------------------------------------------
export function drawCard(ctx, card, x, y, w, opts = {}) {
  const d = CARDS[card.id];
  const h = w * 1.42;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = 26; }
  ctx.fillStyle = grad(ctx, x, y, 0, h, [[0, '#2e2145'], [0.55, '#241a36'], [1, '#17102a']]);
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = opts.selected ? '#ffe66d' : RARITY[d.rarity];
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  // art window
  const ax = x + 9, ay = y + 34, aw = w - 18, ah = h * 0.40;
  ctx.save(); rr(ctx, ax, ay, aw, ah, 9); ctx.clip();
  ctx.fillStyle = grad(ctx, ax, ay, 0, ah, [[0, 'hsl(' + (d.type === 'attack' ? 350 : d.type === 'skill' ? 174 : 270) + ',55%,32%)'], [1, 'hsl(' + (d.type === 'attack' ? 20 : d.type === 'skill' ? 210 : 300) + ',60%,16%)']]);
  ctx.fillRect(ax, ay, aw, ah);
  ctx.fillStyle = 'rgba(253,240,192,.9)'; ctx.beginPath(); ctx.arc(ax + aw - 24, ay + 22, 13, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(10,16,32,.85)';
  ctx.beginPath(); ctx.moveTo(ax, ay + ah);
  for (let px = 0; px <= aw; px += 18) ctx.lineTo(ax + px, ay + ah - 12 - Math.abs(Math.sin(px / 26 + card.id.length)) * 18);
  ctx.lineTo(ax + aw, ay + ah); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 14; i++) ctx.fillRect(ax + ((i * 37 + card.id.length * 13) % aw), ay + 6 + ((i * 23) % (ah * 0.5)), 1.7, 1.7);
  icon(ctx, d.art, ax + aw / 2, ay + ah / 2 - 2, Math.min(aw, ah) * 0.62, '#ffe8a3');
  ctx.restore();
  ctx.strokeStyle = 'rgba(233,196,106,.55)'; ctx.lineWidth = 1.5; rr(ctx, ax, ay, aw, ah, 9); ctx.stroke();
  // name + cost
  text(ctx, cardName(card), x + w / 2 + 8, y + 18, w > 150 ? 16.5 : 14.5, card.up ? '#8affc1' : '#fdf0c0', 'center', 800);
  ctx.fillStyle = opts.unaffordable ? '#5a4a6a' : '#f4a259';
  ctx.beginPath(); ctx.arc(x + 17, y + 17, 15, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffe8a3'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(d.cost), x + 17, y + 18, 17, '#241a36', 'center', 900, 'Verdana, sans-serif');
  // type ribbon
  const ty = ay + ah + 13;
  ctx.fillStyle = TYPEC[d.type];
  rr(ctx, x + w / 2 - 42, ty - 10, 84, 20, 10); ctx.fill();
  text(ctx, d.type.toUpperCase(), x + w / 2, ty + 1, 11.5, '#fff', 'center', 800, 'Verdana, sans-serif');
  wrap(ctx, cardText(card), x + w / 2, ty + 28, w - 22, 17, w > 150 ? 14.5 : 13, '#f1faee');
  if (opts.price !== undefined) {
    ctx.fillStyle = 'rgba(10,8,20,.88)'; rr(ctx, x + w / 2 - 46, y + h - 4, 92, 30, 10); ctx.fill();
    ctx.strokeStyle = '#e9c46a'; ctx.stroke();
    icon(ctx, 'ticket', x + w / 2 - 26, y + h + 11, 20, '#ffd166');
    text(ctx, opts.price + ' gold', x + w / 2 + 10, y + h + 12, 15, '#ffe8a3', 'center', 800);
  }
  if (opts.sold) {
    ctx.fillStyle = 'rgba(8,6,16,.72)'; rr(ctx, x, y, w, h, 14); ctx.fill();
    text(ctx, 'SOLD', x + w / 2, y + h / 2, 30, '#ff8fa3', 'center', 900, 'Verdana, sans-serif');
  }
  ctx.restore();
  return h;
}

function button(ctx, x, y, w, h, label, action, opts = {}) {
  const hover = opts.hover;
  ctx.fillStyle = opts.disabled ? 'rgba(60,50,80,.85)' : grad(ctx, x, y, 0, h, hover ? [[0, '#f4a259'], [1, '#e76f51']] : [[0, '#3a2b4f'], [1, '#241a36']]);
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = opts.disabled ? '#5a4a6a' : '#e9c46a'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 12); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 17, opts.disabled ? '#9a8fb0' : hover ? '#241a36' : '#fdf0c0', 'center', 800);
  if (!opts.disabled) hitboxes.push({ x, y, w, h, action });
}
function chip(ctx, x, y, label, colour) {
  ctx.font = '700 13px Verdana, sans-serif';
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(10,8,20,.82)'; rr(ctx, x, y, w, 24, 12); ctx.fill();
  ctx.strokeStyle = colour; ctx.lineWidth = 1.5; rr(ctx, x, y, w, 24, 12); ctx.stroke();
  text(ctx, label, x + w / 2, y + 13, 13, colour, 'center', 700, 'Verdana, sans-serif');
  return w;
}
function hpBar(ctx, x, y, w, hp, maxHp, colour = '#e63946') {
  ctx.fillStyle = 'rgba(8,6,16,.85)'; rr(ctx, x, y, w, 20, 9); ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    ctx.fillStyle = grad(ctx, x, y, 0, 20, [[0, colour], [1, '#7f1d2d']]);
    rr(ctx, x + 2, y + 2, Math.max(14, (w - 4) * frac), 16, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(253,240,192,.7)'; ctx.lineWidth = 1.5; rr(ctx, x, y, w, 20, 9); ctx.stroke();
  text(ctx, hp + ' / ' + maxHp, x + w / 2, y + 11, 13.5, '#fff', 'center', 800, 'Verdana, sans-serif');
}

function topBar(ctx, run, mouse) {
  ctx.fillStyle = 'rgba(10,8,22,.88)'; ctx.fillRect(0, 0, W, 52);
  ctx.fillStyle = 'rgba(233,196,106,.5)'; ctx.fillRect(0, 52, W, 2);
  icon(ctx, 'heart', 34, 26, 26, '#ff6b81');
  text(ctx, run.hp + '/' + run.maxHp, 56, 27, 18, '#ffd6dd', 'left', 800, 'Verdana, sans-serif');
  icon(ctx, 'ticket', 150, 26, 26, '#ffd166');
  text(ctx, String(run.gold), 172, 27, 18, '#ffe8a3', 'left', 800, 'Verdana, sans-serif');
  text(ctx, run.floor >= 0 ? 'Car ' + (run.floor + 1) + ' of 15' : 'The night line', 250, 27, 16, '#cdbfe8', 'left', 700);
  // relics
  run.relics.forEach((id, i) => {
    const x = 430 + i * 44;
    ctx.fillStyle = 'rgba(58,43,79,.95)'; ctx.beginPath(); ctx.arc(x, 26, 18, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 1.6; ctx.stroke();
    icon(ctx, RELICS[id].art, x, 26, 22, '#ffd98a');
    hitboxes.push({ x: x - 18, y: 8, w: 36, h: 36, action: { kind: 'relicTip', id } });
  });
  // potions
  run.potions.forEach((id, i) => {
    const x = 880 + i * 48;
    ctx.fillStyle = id ? 'rgba(42,157,143,.35)' : 'rgba(40,32,60,.8)';
    ctx.beginPath(); ctx.arc(x, 26, 19, 0, 7); ctx.fill();
    ctx.strokeStyle = id ? '#8affc1' : '#5a4a6a'; ctx.lineWidth = 1.6; ctx.stroke();
    if (id) icon(ctx, 'flask', x, 26, 24, '#8affc1');
    if (id && run.screen === 'combat') hitboxes.push({ x: x - 19, y: 7, w: 38, h: 38, action: { kind: 'potion', index: i } });
  });
  button(ctx, 990, 8, 118, 36, 'Deck (' + run.deck.length + ')', { kind: 'deck' }, { size: 15 });
  button(ctx, 1118, 8, 66, 36, 'Map', { kind: 'mapView' }, { size: 15, disabled: run.screen === 'combat' || run.screen === 'title' });
  button(ctx, 1192, 8, 76, 36, isMuted() ? 'Muted' : 'Sound', { kind: 'mute' }, { size: 14 });
  if (run.tip) {
    ctx.fillStyle = 'rgba(10,8,22,.95)'; rr(ctx, 360, 60, 560, 44, 10); ctx.fill();
    ctx.strokeStyle = '#e9c46a'; rr(ctx, 360, 60, 560, 44, 10); ctx.stroke();
    wrap(ctx, run.tip, 640, 76, 540, 18, 14.5, '#fdf0c0');
  }
}

// --- screens --------------------------------------------------------------
function drawTitle(ctx, run, t, mouse) {
  trainExterior(ctx, t);
  ctx.fillStyle = grad(ctx, 0, 0, 0, 430, [[0, 'rgba(8,8,24,.55)'], [1, 'rgba(8,8,24,0)']]); ctx.fillRect(0, 0, W, 430);
  text(ctx, 'V E S P E R I N E', 640, 118, 84, '#fdf0c0', 'center', 900);
  ctx.strokeStyle = '#e9c46a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(360, 172); ctx.lineTo(920, 172); ctx.stroke();
  icon(ctx, 'ticket', 640, 172, 30, '#ffd166');
  text(ctx, 'the night train deck', 640, 208, 30, '#cdbfe8', 'center', 600);
  wrap(ctx, 'You are the stoker. Fifteen cars of the dead stand between you and Conductor Vesper. '
    + 'Build your deck card by card, read every passenger\u2019s intent, and do not miss the last stop.',
    640, 252, 760, 26, 18, '#f1faee');
  button(ctx, 490, 322, 300, 58, 'BOARD THE TRAIN', { kind: 'start' }, { size: 21, hover: mouse && mouse.x > 490 && mouse.x < 790 && mouse.y > 322 && mouse.y < 380 });
  text(ctx, 'Click a card, then its target  ·  Keys 1–9 play cards  ·  E ends turn  ·  D views deck', 640, 694, 15.5, '#cdbfe8', 'center', 600);
  text(ctx, 'Seed ' + run.seed + ' — the same seed deals the same night', 640, 664, 14, '#8d99ae', 'center', 600);
}

function drawCombat(ctx, run, t, mouse) {
  carInterior(ctx, t);
  const c = run.combat;
  // player
  figure(ctx, 248, 356, 1.18, { hue: 174, kind: 'stoker', t, player: true });
  text(ctx, 'THE STOKER', 248, 492, 16, '#a7f3c9', 'center', 800, 'Verdana, sans-serif');
  hpBar(ctx, 158, 504, 180, run.hp, run.maxHp, '#2a9d8f');
  let cx = 120;
  if (c.block > 0) cx += chip(ctx, cx, 532, 'Block ' + c.block, '#9ad1ff') + 6;
  if (c.strength) cx += chip(ctx, cx, 532, 'Str +' + c.strength, '#ffb3c6') + 6;
  if (c.weak) cx += chip(ctx, cx, 532, 'Weak ' + c.weak, '#cdbfe8') + 6;
  if (c.vuln) cx += chip(ctx, cx, 532, 'Vuln ' + c.vuln, '#ff8fa3') + 6;
  if (c.cinders) cx += chip(ctx, cx, 532, 'Cinders ' + c.cinders, '#ff9f43') + 6;
  if (c.powers.length) {
    text(ctx, 'Powers: ' + c.powers.map(p => p.name).join(' · '), 248, 574, 13.5, '#d8b4fe', 'center', 700);
  }
  // enemies
  const alive = c.enemies;
  const positions = alive.length === 1 ? [920] : alive.length === 2 ? [800, 1075] : [660, 900, 1120];
  alive.forEach((e, i) => {
    const x = positions[i] || 920, y = e.boss ? 330 : 356;
    e.x = x; e.y = y;
    if (e.flash > 0) e.flash = Math.max(0, e.flash - 0.04);
    if (e.dead) {
      ctx.globalAlpha = 0.28;
      figure(ctx, x, y + 26, e.boss ? 1.5 : 1.12, { hue: e.hue, kind: e.kind, t });
      ctx.globalAlpha = 1;
      text(ctx, 'dissolved', x, y + 60, 15, '#8d99ae', 'center', 700);
      return;
    }
    const targeted = run.selected && CARDS[run.selected.id].target;
    if (targeted) {
      const pulse = 1 + Math.sin(t / 160) * 0.05;
      ctx.strokeStyle = 'rgba(255,209,102,.9)'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
      ctx.beginPath(); ctx.ellipse(x, y + 8, 104 * pulse, 168 * pulse, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
    figure(ctx, x, y, e.boss ? 1.5 : 1.14, { hue: e.hue, kind: e.kind, flash: e.flash, t });
    // intent bubble
    const label = intentText(e);
    ctx.font = '800 17px Verdana, sans-serif';
    const bw = ctx.measureText(label).width + 34;
    const by = Math.max(66, y - (e.boss ? 268 : 218));
    ctx.fillStyle = 'rgba(10,8,22,.92)'; rr(ctx, x - bw / 2, by, bw, 36, 16); ctx.fill();
    ctx.strokeStyle = e.intent && e.intent.k === 'atk' ? '#ff6b6b' : '#e9c46a'; ctx.lineWidth = 2;
    rr(ctx, x - bw / 2, by, bw, 36, 16); ctx.stroke();
    text(ctx, label, x, by + 19, 17, e.intent && e.intent.k === 'atk' ? '#ffd6dd' : '#ffe8a3', 'center', 800, 'Verdana, sans-serif');
    text(ctx, 'intent', x, by - 12, 11.5, '#cdbfe8', 'center', 700, 'Verdana, sans-serif');
    text(ctx, e.name.toUpperCase(), x, 492, 15.5, '#fdf0c0', 'center', 800, 'Verdana, sans-serif');
    hpBar(ctx, x - 92, 504, 184, e.hp, e.maxHp);
    let ex = x - 92;
    if (e.block > 0) ex += chip(ctx, ex, 532, 'Block ' + e.block, '#9ad1ff') + 6;
    if (e.strength) ex += chip(ctx, ex, 532, 'Str +' + e.strength, '#ffb3c6') + 6;
    if (e.weak) ex += chip(ctx, ex, 532, 'Weak ' + e.weak, '#cdbfe8') + 6;
    if (e.vuln) ex += chip(ctx, ex, 532, 'Vuln ' + e.vuln, '#ff8fa3') + 6;
    if (e.cinders) ex += chip(ctx, ex, 532, 'Cinders ' + e.cinders, '#ff9f43') + 6;
    hitboxes.push({ x: x - 100, y: y - 190, w: 200, h: 330, action: { kind: 'enemy', enemy: e } });
  });
  // log
  ctx.fillStyle = 'rgba(10,8,22,.72)'; rr(ctx, 356, 66, 420, 92, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(233,196,106,.45)'; rr(ctx, 356, 66, 420, 92, 12); ctx.stroke();
  run.log.slice(-4).forEach((line, i) => {
    text(ctx, line, 566, 86 + i * 20, 14.5, i === run.log.slice(-4).length - 1 ? '#fdf0c0' : '#b8aed4', 'center', 600);
  });
  text(ctx, 'Turn ' + c.turn, 566, 176, 14, '#8d99ae', 'center', 700, 'Verdana, sans-serif');
  // energy orb
  const eg = ctx.createRadialGradient(96, 648, 6, 96, 648, 52);
  eg.addColorStop(0, '#ffe8a3'); eg.addColorStop(0.6, '#f4a259'); eg.addColorStop(1, '#9c4221');
  ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(96, 648, 46, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fdf0c0'; ctx.lineWidth = 3; ctx.stroke();
  icon(ctx, 'flame', 96, 632, 30, '#7c2d12');
  text(ctx, c.energy + ' / ' + c.maxEnergy, 96, 662, 19, '#241a36', 'center', 900, 'Verdana, sans-serif');
  text(ctx, 'ENERGY', 96, 706, 11.5, '#ffe8a3', 'center', 800, 'Verdana, sans-serif');
  // piles
  const pile = (x, label, n, colour) => {
    ctx.fillStyle = 'rgba(20,14,38,.92)'; rr(ctx, x, 612, 64, 84, 9); ctx.fill();
    ctx.strokeStyle = colour; ctx.lineWidth = 2; rr(ctx, x, 612, 64, 84, 9); ctx.stroke();
    icon(ctx, 'ticket', x + 32, 642, 34, colour);
    text(ctx, String(n), x + 32, 674, 17, '#fff', 'center', 900, 'Verdana, sans-serif');
    text(ctx, label, x + 32, 706, 11, colour, 'center', 800, 'Verdana, sans-serif');
  };
  pile(158, 'DRAW', c.drawPile.length, '#4cc9f0');
  pile(1058, 'DISCARD', c.discard.length, '#cdbfe8');
  // end turn
  button(ctx, 1136, 612, 128, 84, 'END TURN', { kind: 'endTurn' }, { size: 18 });
  text(ctx, 'key E', 1200, 706, 11.5, '#cdbfe8', 'center', 700, 'Verdana, sans-serif');
  // hand
  const hand = c.hand;
  const cw = hand.length > 7 ? 120 : 134;
  const totalW = hand.length * (cw * 0.82);
  let hx = 640 - totalW / 2;
  hand.forEach((card, i) => {
    const d = CARDS[card.id];
    const selected = run.selected && run.selected.uid === card.uid;
    const hover = mouse && mouse.x >= hx && mouse.x <= hx + cw && mouse.y >= 500;
    const lift = selected ? 64 : hover ? 34 : 0;
    const angle = (i - (hand.length - 1) / 2) * 0.045;
    const y = 522 - lift + Math.abs(i - (hand.length - 1) / 2) * 6;
    drawCard(ctx, card, hx, y, cw, {
      angle, selected, unaffordable: c.energy < d.cost,
      glow: selected ? '#ffe66d' : c.energy >= d.cost ? 'rgba(244,162,89,.35)' : null,
    });
    text(ctx, String(i + 1), hx + cw - 14, y + 16, 12, '#8d99ae', 'center', 800, 'Verdana, sans-serif');
    hitboxes.push({ x: hx, y, w: cw, h: cw * 1.42, action: { kind: 'handCard', card } });
    hx += cw * 0.82;
  });
  if (run.selected) {
    text(ctx, CARDS[run.selected.id].target ? 'Choose a target for ' + cardName(run.selected) + ' — click an enemy (Esc to cancel)'
      : 'Click ' + cardName(run.selected) + ' again to play it', 640, 500, 16.5, '#ffe66d', 'center', 800);
  }
}

const NODE_META = {
  combat: { label: 'Fight', art: 'sword', colour: '#ff8fa3' },
  elite: { label: 'Elite', art: 'ghost', colour: '#ffd166' },
  rest: { label: 'Rest', art: 'moon', colour: '#8affc1' },
  shop: { label: 'Shop', art: 'ticket', colour: '#4cc9f0' },
  event: { label: 'Event', art: 'eye', colour: '#d8b4fe' },
  treasure: { label: 'Treasure', art: 'key', colour: '#ffe66d' },
  boss: { label: 'BOSS', art: 'train', colour: '#ff6b6b' },
};
function nodePos(node) {
  return { x: 250 + node.lane * 128, y: 668 - node.floor * 36 };
}
function drawMap(ctx, run, t, mouse) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, '#0b1026'], [0.6, '#1b2a4a'], [1, '#241a36']]);
  ctx.fillRect(0, 0, W, H);
  stars(ctx, t, 60);
  text(ctx, 'THE NIGHT LINE', 640, 84, 34, '#fdf0c0', 'center', 900);
  text(ctx, 'Choose the next car. Every route ends at Conductor Vesper.', 640, 114, 16.5, '#cdbfe8', 'center', 600);
  const reach = reachable(run);
  // edges
  for (const floor of run.map) for (const n of floor) {
    const a = nodePos(n);
    for (const id of n.next) {
      let m = null;
      for (const f2 of run.map) for (const cand of f2) if (cand.id === id) m = cand;
      if (!m) continue;
      const b = nodePos(m);
      const live = reach.includes(m) && (!run.node || run.node === n);
      ctx.strokeStyle = live ? 'rgba(255,209,102,.95)' : 'rgba(140,150,190,.34)';
      ctx.lineWidth = live ? 3.4 : 2;
      ctx.setLineDash(live ? [] : [5, 6]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const floor of run.map) for (const n of floor) {
    const p = nodePos(n);
    const meta = NODE_META[n.type];
    const isReach = reach.includes(n);
    const isHere = run.node === n;
    const r = n.type === 'boss' ? 30 : 21;
    if (isReach) {
      const pulse = 1 + Math.sin(t / 220) * 0.14;
      ctx.strokeStyle = 'rgba(255,230,109,.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * pulse + 6, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = n.done ? 'rgba(50,42,74,.95)' : 'rgba(20,16,42,.97)';
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = isHere ? '#8affc1' : meta.colour; ctx.lineWidth = isHere || isReach ? 3.4 : 2;
    ctx.stroke();
    icon(ctx, meta.art, p.x, p.y, r * 1.15, n.done && !isHere ? '#6b6390' : meta.colour);
    if (n.type === 'boss' || isReach) text(ctx, meta.label, p.x, p.y + r + 13, 13, meta.colour, 'center', 800, 'Verdana, sans-serif');
    if (isHere) text(ctx, 'YOU', p.x, p.y - r - 12, 12, '#8affc1', 'center', 900, 'Verdana, sans-serif');
    if (isReach) hitboxes.push({ x: p.x - 30, y: p.y - 30, w: 60, h: 60, action: { kind: 'node', node: n } });
  }
  // legend + deck summary
  ctx.fillStyle = 'rgba(10,8,22,.86)'; rr(ctx, 1024, 150, 224, 430, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(233,196,106,.5)'; rr(ctx, 1024, 150, 224, 430, 14); ctx.stroke();
  text(ctx, 'CARS', 1136, 178, 17, '#fdf0c0', 'center', 900, 'Verdana, sans-serif');
  Object.entries(NODE_META).forEach(([k, meta], i) => {
    const y = 212 + i * 36;
    icon(ctx, meta.art, 1062, y, 26, meta.colour);
    text(ctx, meta.label + (k === 'elite' ? ' — relic' : k === 'rest' ? ' — heal/upgrade' : k === 'shop' ? ' — spend gold' : ''), 1086, y, 14.5, '#f1faee', 'left', 700);
  });
  text(ctx, 'Deck: ' + run.deck.length + ' cards', 1136, 478, 15, '#cdbfe8', 'center', 700);
  text(ctx, 'Relics: ' + run.relics.length, 1136, 504, 15, '#cdbfe8', 'center', 700);
  text(ctx, 'Kills: ' + run.kills, 1136, 530, 15, '#cdbfe8', 'center', 700);
  ctx.fillStyle = 'rgba(10,8,22,.86)'; rr(ctx, 32, 150, 180, 300, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(233,196,106,.5)'; rr(ctx, 32, 150, 180, 300, 14); ctx.stroke();
  text(ctx, 'YOUR DECK', 122, 178, 16, '#fdf0c0', 'center', 900, 'Verdana, sans-serif');
  const counts = {};
  for (const card of run.deck) counts[cardName(card)] = (counts[cardName(card)] || 0) + 1;
  Object.entries(counts).slice(0, 11).forEach(([name, n], i) => {
    text(ctx, n + '× ' + name, 48, 208 + i * 21, 13.5, '#e6def7', 'left', 600);
  });
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(12,9,26,.94)'; rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2.4; rr(ctx, x, y, w, h, 18); ctx.stroke();
  if (title) text(ctx, title, x + w / 2, y + 42, 34, '#fdf0c0', 'center', 900);
}
function drawReward(ctx, run, t) {
  carInterior(ctx, t);
  panel(ctx, 190, 96, 900, 540, run.reward.kind === 'treasure' ? 'A LOCKED LUGGAGE RACK' : 'THE CAR FALLS QUIET');
  let y = 168;
  if (run.reward.gold) { icon(ctx, 'ticket', 560, y, 30, '#ffd166'); text(ctx, '+' + run.reward.gold + ' gold', 590, y + 1, 21, '#ffe8a3', 'left', 800); y += 40; }
  if (run.reward.relic) {
    icon(ctx, RELICS[run.reward.relic].art, 470, y, 34, '#ffd98a');
    text(ctx, 'Relic: ' + RELICS[run.reward.relic].name + ' — ' + RELICS[run.reward.relic].text, 500, y + 1, 18, '#fdf0c0', 'left', 700);
    y += 42;
  }
  if (run.reward.potion) { text(ctx, 'Potion: ' + POTIONS[run.reward.potion].name, 640, y, 18, '#8affc1', 'center', 700); y += 38; }
  if (run.reward.cards.length) {
    text(ctx, 'Choose a card for your deck', 640, y + 6, 20, '#cdbfe8', 'center', 700);
    run.reward.cards.forEach((card, i) => {
      const x = 330 + i * 225;
      drawCard(ctx, card, x, y + 34, 190, { glow: 'rgba(255,209,102,.4)' });
      hitboxes.push({ x, y: y + 34, w: 190, h: 270, action: { kind: 'rewardCard', card } });
    });
    button(ctx, 560, 574, 160, 46, 'Skip card', { kind: 'skipReward' });
  } else {
    button(ctx, 530, 520, 220, 54, 'Back to the map', { kind: 'skipReward' }, { size: 18 });
  }
}
function drawShop(ctx, run, t) {
  carInterior(ctx, t);
  panel(ctx, 90, 82, 1100, 566, 'THE BUFFET-CAR SHOP');
  text(ctx, 'The shopkeeper has no face, only excellent prices.  You have ' + run.gold + ' gold.', 640, 162, 17, '#cdbfe8', 'center', 600);
  run.shop.cards.forEach((item, i) => {
    const x = 130 + i * 208;
    drawCard(ctx, item.card, x, 196, 178, { price: item.price, sold: item.sold, unaffordable: run.gold < item.price });
    if (!item.sold) hitboxes.push({ x, y: 196, w: 178, h: 260, action: { kind: 'shopCard', item } });
  });
  const s = run.shop;
  if (s.relic) {
    button(ctx, 150, 512, 380, 56, (s.relic.sold ? 'SOLD — ' : '') + RELICS[s.relic.id].name + ' · ' + s.relic.price + 'g',
      { kind: 'shopRelic' }, { disabled: s.relic.sold || run.gold < s.relic.price, size: 16 });
    text(ctx, RELICS[s.relic.id].text, 340, 590, 14.5, '#cdbfe8', 'center', 600);
  }
  button(ctx, 560, 512, 300, 56, (s.potion.sold ? 'SOLD — ' : '') + POTIONS[s.potion.id].name + ' · ' + s.potion.price + 'g',
    { kind: 'shopPotion' }, { disabled: s.potion.sold || run.gold < s.potion.price, size: 16 });
  text(ctx, POTIONS[s.potion.id].text, 710, 590, 14.5, '#cdbfe8', 'center', 600);
  button(ctx, 890, 512, 260, 56, s.removed ? 'Card removed' : 'Remove a card · ' + s.removePrice + 'g',
    { kind: 'shopRemoveMode' }, { disabled: s.removed || run.gold < s.removePrice, size: 16 });
  button(ctx, 1080, 596, 90, 40, 'Leave', { kind: 'toMap' }, { size: 16 });
}
function drawRest(ctx, run, t) {
  carInterior(ctx, t);
  panel(ctx, 290, 130, 700, 460, 'A QUIET SLEEPER CAR');
  icon(ctx, 'moon', 640, 238, 74, '#8affc1');
  wrap(ctx, 'Bunks made with hospital corners. The train hums a lullaby in a key that does not exist. '
    + 'Rest, or sharpen a card by lamplight.', 640, 306, 560, 25, 17.5, '#f1faee');
  if (!run.rest.used) {
    button(ctx, 370, 392, 250, 64, 'Rest — heal ' + Math.round(run.maxHp * 0.3) + ' HP', { kind: 'restHeal' }, { size: 17 });
    button(ctx, 660, 392, 250, 64, 'Upgrade a card', { kind: 'restUpgradeMode' }, { size: 17 });
  } else {
    text(ctx, 'You feel the rails settle under you.', 640, 420, 18, '#8affc1', 'center', 700);
  }
  button(ctx, 540, 500, 200, 50, 'Back to the map', { kind: 'toMap' });
}
function drawEvent(ctx, run, t) {
  carInterior(ctx, t);
  const ev = run.event;
  panel(ctx, 300, 110, 680, 500, '');
  icon(ctx, ev.art, 640, 196, 72, '#d8b4fe');
  text(ctx, ev.title, 640, 262, 30, '#fdf0c0', 'center', 900);
  wrap(ctx, ev.body, 640, 306, 560, 25, 17.5, '#f1faee');
  if (ev.resolved) {
    wrap(ctx, ev.resolved, 640, 392, 560, 25, 18, '#8affc1');
    button(ctx, 540, 500, 200, 52, 'Back to the map', { kind: 'toMap' });
  } else {
    ev.choices.forEach((choice, i) => {
      const y = 392 + i * 66;
      const disabled = choice.needGold && run.gold < choice.needGold;
      button(ctx, 380, y, 520, 54, choice.label, { kind: 'eventChoice', choice }, { disabled, size: 16.5 });
      text(ctx, choice.hint, 640, y + 68 - 12, 13.5, '#8d99ae', 'center', 600);
    });
  }
}
function drawEnd(ctx, run, t, victory) {
  trainExterior(ctx, t);
  ctx.fillStyle = 'rgba(8,8,24,.55)'; ctx.fillRect(0, 0, W, H);
  icon(ctx, victory ? 'moon' : 'ghost', 640, 196, 96, victory ? '#ffe66d' : '#cdbfe8');
  text(ctx, victory ? 'THE LAST STOP IS YOURS' : 'THE TRAIN KEEPS YOU', 640, 292, 52, '#fdf0c0', 'center', 900);
  wrap(ctx, victory
    ? 'Conductor Vesper punches your ticket one final time, and bows. Dawn is a station you had forgotten existed.'
    : 'Somewhere down the line, a new passenger takes your seat. The timetable gains a name.',
    640, 348, 720, 27, 19, '#f1faee');
  const rows = [
    ['Cars travelled', String(Math.max(0, run.floor + 1) + ' of 15')],
    ['Passengers defeated', String(run.kills)],
    ['Cards in deck', String(run.deck.length)],
    ['Relics gathered', String(run.relics.length)],
    ['Cards played', String(run.stats.cardsPlayed)],
    ['Damage dealt', String(run.stats.damageDealt)],
    ['Gold earned', String(run.stats.goldEarned)],
  ];
  rows.forEach(([k, val], i) => {
    text(ctx, k, 520, 428 + i * 27, 16.5, '#cdbfe8', 'right', 600);
    text(ctx, val, 545, 428 + i * 27, 16.5, '#fdf0c0', 'left', 800);
  });
  button(ctx, 500, 632, 280, 54, 'Ride again (new seed)', { kind: 'restart' }, { size: 18 });
}
function drawDeckOverlay(ctx, run, mode) {
  ctx.fillStyle = 'rgba(6,5,16,.93)'; ctx.fillRect(0, 52, W, H - 52);
  const titles = { deck: 'YOUR DECK (' + run.deck.length + ')', upgrade: 'CHOOSE A CARD TO UPGRADE', remove: 'CHOOSE A CARD TO REMOVE' };
  text(ctx, titles[mode] || titles.deck, 640, 92, 30, '#fdf0c0', 'center', 900);
  const sorted = run.deck.slice().sort((a, b) => CARDS[a.id].cost - CARDS[b.id].cost || a.id.localeCompare(b.id));
  const perRow = 8, cw = 132;
  sorted.forEach((card, i) => {
    const x = 92 + (i % perRow) * (cw + 12);
    const y = 122 + Math.floor(i / perRow) * (cw * 1.42 + 14);
    if (y > 560) return;
    drawCard(ctx, card, x, y, cw, { glow: mode !== 'deck' && !card.up ? 'rgba(138,255,193,.45)' : null });
    if (mode === 'upgrade' && !card.up) hitboxes.push({ x, y, w: cw, h: cw * 1.42, action: { kind: 'upgradeCard', card } });
    if (mode === 'remove') hitboxes.push({ x, y, w: cw, h: cw * 1.42, action: { kind: 'removeCard', card } });
  });
  button(ctx, 560, 650, 160, 46, 'Close (Esc)', { kind: 'closeOverlay' });
}

export function render(ctx, run, t, mouse) {
  hitboxes = [];
  ctx.save();
  if (run.shake > 0) {
    const s = run.shake * 7;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    run.shake = Math.max(0, run.shake - 0.06);
  }
  if (run.screen === 'title') drawTitle(ctx, run, t, mouse);
  else if (run.screen === 'combat') drawCombat(ctx, run, t, mouse);
  else if (run.screen === 'map') drawMap(ctx, run, t, mouse);
  else if (run.screen === 'reward' || run.screen === 'treasure') drawReward(ctx, run, t);
  else if (run.screen === 'shop') drawShop(ctx, run, t);
  else if (run.screen === 'rest') drawRest(ctx, run, t);
  else if (run.screen === 'event') drawEvent(ctx, run, t);
  else if (run.screen === 'victory') drawEnd(ctx, run, t, true);
  else if (run.screen === 'defeat') drawEnd(ctx, run, t, false);
  ctx.restore();
  if (run.screen !== 'title') topBar(ctx, run, mouse);
  if (run.overlay) drawDeckOverlay(ctx, run, run.overlay);
  // floaters
  run.floater = run.floater.filter(f => f.t < 1.4);
  for (const f of run.floater) {
    f.t += 0.016;
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    text(ctx, f.text, f.x, f.y - f.t * 46, 22, f.colour, 'center', 900, 'Verdana, sans-serif');
    ctx.globalAlpha = 1;
  }
}
