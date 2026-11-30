// The heads-up display, drawn in the same wood-and-ember art as the vale:
// health and hunger bars, the pack hotbar, and the day clock that tells you
// how long until the dark starts moving.
import { VIEW_W, VIEW_H, HEALTH_MAX, HUNGER_MAX } from './config.js';

const PANEL = 'rgba(38, 26, 18, 0.88)';
const PANEL_EDGE = '#8a6a45';
const INK = '#f5e8d5';
const DIM = '#c9b18c';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, fraction, fill, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, fraction)), h - 4);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${Math.ceil(value)}`, x + 6, y + h - 5);
}

function drawSlot(ctx, x, y, size, label, count, keyHint, drawIcon) {
  panel(ctx, x, y, size, size + 16);
  drawIcon(ctx, x + size / 2, y + size / 2 - 4);
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(count), x + size - 6, y + size - 6);
  ctx.fillStyle = DIM;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${label} [${keyHint}]`, x + size / 2, y + size + 12);
}

function iconWood(ctx, cx, cy) {
  ctx.fillStyle = '#9c6b3f';
  ctx.fillRect(cx - 12, cy - 4, 24, 8);
  ctx.fillStyle = '#c99a63';
  ctx.beginPath(); ctx.arc(cx + 12, cy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6e4a28'; ctx.stroke();
}
function iconStone(ctx, cx, cy) {
  ctx.fillStyle = '#9aa3ab';
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy + 7); ctx.lineTo(cx - 6, cy - 8); ctx.lineTo(cx + 5, cy - 9);
  ctx.lineTo(cx + 12, cy + 2); ctx.lineTo(cx + 8, cy + 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5d666e'; ctx.stroke();
}
function iconBerry(ctx, cx, cy) {
  ctx.fillStyle = '#c93b5e';
  for (const [dx, dy] of [[-6, 2], [5, 3], [0, -6]]) {
    ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#4d8f3f';
  ctx.fillRect(cx - 2, cy - 13, 8, 4);
}
function iconFiber(ctx, cx, cy) {
  ctx.strokeStyle = '#d8c27a';
  ctx.lineWidth = 3;
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath(); ctx.moveTo(cx + dx, cy + 9); ctx.quadraticCurveTo(cx + dx + 3, cy, cx + dx - 2, cy - 10); ctx.stroke();
  }
}
function iconBandage(ctx, cx, cy) {
  ctx.fillStyle = '#efe6d8';
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.5); ctx.fillRect(-13, -5, 26, 10); ctx.restore();
  ctx.fillStyle = '#c93b5e';
  ctx.fillRect(cx - 2, cy - 6, 4, 12); ctx.fillRect(cx - 6, cy - 2, 12, 4);
}

const WEATHER_LABEL = { clear: 'Clear skies', rain: 'Rain — hunger bites faster', fog: 'Fog — things move quicker', wind: 'Wind in the pines' };

export function drawHud(ctx, world, player, bag, message) {
  panel(ctx, 14, 14, 300, 86);
  bar(ctx, 26, 26, 276, 22, player.health / HEALTH_MAX, '#d84a3a', 'HEALTH', player.health);
  bar(ctx, 26, 56, 276, 22, player.hunger / HUNGER_MAX, '#e8a33a', 'HUNGER', player.hunger);

  panel(ctx, VIEW_W / 2 - 170, 14, 340, 62);
  ctx.fillStyle = INK;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${world.day}  ·  ${world.clockText()}`, VIEW_W / 2, 44);
  ctx.fillStyle = world.isNight() ? '#b9c8ff' : '#ffd98a';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(world.isNight() ? 'NIGHT — stay by the fire' : world.phaseName().toUpperCase(), VIEW_W / 2, 66);

  panel(ctx, VIEW_W - 314, 14, 300, 62);
  ctx.fillStyle = DIM;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(WEATHER_LABEL[world.weather] ?? world.weather, VIEW_W - 164, 40);
  ctx.fillStyle = INK;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('E gather · F eat · 1 fire · 2 wall · B/H heal', VIEW_W - 164, 62);

  const slot = 62;
  const gap = 8;
  const total = slot * 5 + gap * 4;
  const startX = VIEW_W / 2 - total / 2;
  const y = VIEW_H - slot - 30;
  drawSlot(ctx, startX, y, slot, 'Wood', bag.wood, '1', iconWood);
  drawSlot(ctx, startX + (slot + gap), y, slot, 'Stone', bag.stone, '1', iconStone);
  drawSlot(ctx, startX + (slot + gap) * 2, y, slot, 'Berry', bag.berry, 'F', iconBerry);
  drawSlot(ctx, startX + (slot + gap) * 3, y, slot, 'Fiber', bag.fiber, 'B', iconFiber);
  drawSlot(ctx, startX + (slot + gap) * 4, y, slot, 'Bandage', bag.bandage, 'H', iconBandage);

  if (message && message.text) {
    ctx.font = 'bold 17px system-ui, sans-serif';
    const w = ctx.measureText(message.text).width + 36;
    panel(ctx, VIEW_W / 2 - w / 2, VIEW_H - 150, w, 36);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(message.text, VIEW_W / 2, VIEW_H - 126);
  }
}
