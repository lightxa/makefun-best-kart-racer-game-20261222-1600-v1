// Heads up display: lap counter, position, race clock, speed, held item,
// live standings, track minimap, countdown, title and finish screens.
import { VIEW_W, VIEW_H } from './render.js';
import { TOTAL_LAPS, TRACK_NAME } from './track.js';
import { ITEMS, MAX_SPEED, playerPosition, rankRacers } from './physics.js';

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(14,16,34,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function ordinal(n) {
  return n + (['th', 'st', 'nd', 'rd'][n] || 'th');
}

export function drawHud(ctx, state) {
  const player = state.racers[0];
  const pos = playerPosition(state.racers);
  ctx.textBaseline = 'alphabetic';

  // Lap, position and clock across the top.
  panel(ctx, 22, 18, 236, 84);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd60a';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 40, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(TRACK_NAME.toUpperCase(), 40, 90);

  panel(ctx, VIEW_W / 2 - 118, 18, 236, 84);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText(ordinal(pos), VIEW_W / 2 - 38, 74);
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(`/ ${state.racers.length}`, VIEW_W / 2 + 42, 74);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('POSITION', VIEW_W / 2, 95);

  panel(ctx, VIEW_W - 258, 18, 236, 84);
  ctx.fillStyle = '#fff';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(formatTime(state.time), VIEW_W - 140, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(player.bestLap ? `BEST ${formatTime(player.bestLap)}` : 'RACE TIME', VIEW_W - 140, 90);

  // Live standings on the right.
  const ranked = rankRacers(state.racers);
  panel(ctx, VIEW_W - 196, 118, 174, ranked.length * 30 + 16, 0.5);
  ctx.textAlign = 'left';
  ranked.forEach((r, i) => {
    const y = 146 + i * 30;
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.roundRect(VIEW_W - 182, y - 15, 16, 16, 4); ctx.fill();
    ctx.fillStyle = r.isPlayer ? '#ffd60a' : '#fff';
    ctx.font = `${r.isPlayer ? '900' : '700'} 18px system-ui, sans-serif`;
    ctx.fillText(`${i + 1}. ${r.name}`, VIEW_W - 158, y);
    if (r.finished) {
      ctx.fillStyle = '#7bf1a8';
      ctx.font = '800 14px system-ui, sans-serif';
      ctx.fillText('FIN', VIEW_W - 66, y);
    }
  });

  drawMinimap(ctx, state);

  // Held item slot, bottom left.
  panel(ctx, 22, VIEW_H - 148, 132, 126, 0.68);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('ITEM · SPACE', 88, VIEW_H - 122);
  if (player.item) {
    const item = ITEMS[player.item];
    const grad = ctx.createLinearGradient(40, VIEW_H - 112, 136, VIEW_H - 40);
    grad.addColorStop(0, '#ff5d8f'); grad.addColorStop(0.55, '#ffb703'); grad.addColorStop(1, '#00c2ff');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(44, VIEW_H - 114, 88, 72, 14); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '900 46px system-ui, sans-serif';
    ctx.fillText(item.icon, 88, VIEW_H - 62);
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText(item.label, 88, VIEW_H - 30);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.roundRect(44, VIEW_H - 114, 88, 72, 14); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('?', 88, VIEW_H - 66);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('GRAB A BOX', 88, VIEW_H - 30);
  }
  if (player.shieldT > 0) {
    ctx.fillStyle = '#8be9ff';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText('SHIELD UP', 88, VIEW_H - 156);
  }

  // Speedometer, bottom right.
  panel(ctx, VIEW_W - 224, VIEW_H - 128, 202, 106, 0.68);
  const kmh = Math.round((player.speed / MAX_SPEED) * 148);
  ctx.fillStyle = player.boostT > 0 ? '#00f5d4' : '#fff';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.fillText(String(kmh), VIEW_W - 138, VIEW_H - 62);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('KM/H', VIEW_W - 62, VIEW_H - 62);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.roundRect(VIEW_W - 206, VIEW_H - 46, 166, 10, 5); ctx.fill();
  ctx.fillStyle = player.boostT > 0 ? '#00f5d4' : '#ffd60a';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 206, VIEW_H - 46, 166 * Math.min(1, player.speed / (MAX_SPEED * 1.34)), 10, 5);
  ctx.fill();

  if (state.message && state.messageT > 0) {
    ctx.textAlign = 'center';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(14,16,34,0.85)';
    ctx.strokeText(state.message, VIEW_W / 2, 196);
    ctx.fillStyle = '#ffd60a';
    ctx.fillText(state.message, VIEW_W / 2, 196);
  }
}

function drawMinimap(ctx, state) {
  const cx = 112, cy = 232, rx = 78, ry = 58;
  panel(ctx, 22, 118, 180, 150, 0.5);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const wobble = 1 + Math.sin(a * 3) * 0.13;
    const x = cx + Math.cos(a) * rx * wobble;
    const y = cy + Math.sin(a) * ry * wobble;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Chequered start tick at the top.
  ctx.fillStyle = '#fff';
  ctx.fillRect(cx - 3, cy - ry * 1.13 - 8, 6, 16);
  ctx.fillStyle = '#14141c';
  ctx.fillRect(cx - 3, cy - ry * 1.13 - 8, 3, 8);
  ctx.fillRect(cx, cy - ry * 1.13, 3, 8);
  for (const r of [...state.racers].reverse()) {
    const frac = ((r.progress % state.track.length) + state.track.length) % state.track.length / state.track.length;
    const a = frac * Math.PI * 2 - Math.PI / 2;
    const wobble = 1 + Math.sin(a * 3) * 0.13;
    const x = cx + Math.cos(a) * rx * wobble;
    const y = cy + Math.sin(a) * ry * wobble;
    ctx.fillStyle = r.color;
    ctx.strokeStyle = r.isPlayer ? '#fff' : 'rgba(0,0,0,0.5)';
    ctx.lineWidth = r.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(x, y, r.isPlayer ? 8 : 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER BAY', cx, 140);
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,12,30,0.42)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(14,16,34,0.9)';
  ctx.strokeText('EMBER BAY', VIEW_W / 2, 168);
  ctx.fillStyle = '#ffd60a';
  ctx.fillText('EMBER BAY', VIEW_W / 2, 168);
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.strokeText('KART CLUB', VIEW_W / 2, 228);
  ctx.fillStyle = '#fff';
  ctx.fillText('KART CLUB', VIEW_W / 2, 228);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffe8c2';
  ctx.fillText('3 laps · 8 karts · items, drift boost and one ember shortcut', VIEW_W / 2, 272);
  const pulse = 0.75 + Math.sin(state.wallTime * 4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#00f5d4';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO RACE', VIEW_W / 2, 612);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('Arrows / WASD drive · Shift drift · Space item · P pause · R restart', VIEW_W / 2, 652);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Grab rainbow boxes. Behind? The boxes hand you a way back.', VIEW_W / 2, 684);
}

export function drawCountdown(ctx, state) {
  const n = Math.ceil(state.countdown);
  ctx.textAlign = 'center';
  // Start lights.
  for (let i = 0; i < 3; i++) {
    const lit = state.countdown <= 3 - i;
    ctx.fillStyle = 'rgba(14,16,34,0.8)';
    ctx.beginPath(); ctx.arc(VIEW_W / 2 - 90 + i * 90, 150, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lit ? (n === 0 ? '#2ee66b' : '#e5484d') : 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(VIEW_W / 2 - 90 + i * 90, 150, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = '900 130px system-ui, sans-serif';
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(14,16,34,0.9)';
  const text = state.countdown > 0 ? String(n) : 'GO!';
  ctx.strokeText(text, VIEW_W / 2, 330);
  ctx.fillStyle = state.countdown > 0 ? '#ffd60a' : '#2ee66b';
  ctx.fillText(text, VIEW_W / 2, 330);
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Hold ↑ to launch · Shift through corners to charge a drift boost', VIEW_W / 2, 378);
}

export function drawFinish(ctx, state) {
  const ranked = rankRacers(state.racers);
  const pos = ranked.findIndex((r) => r.isPlayer) + 1;
  ctx.fillStyle = 'rgba(10,12,30,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 300, 92, 600, 500, 0.82);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd60a';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(pos === 1 ? 'YOU WIN!' : `FINISHED ${ordinal(pos)}`, VIEW_W / 2, 172);
  ctx.fillStyle = '#fff';
  ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillText(`${TRACK_NAME} · ${TOTAL_LAPS} laps · ${formatTime(state.racers[0].finishTime || state.time)}`, VIEW_W / 2, 208);
  ranked.forEach((r, i) => {
    const y = 258 + i * 38;
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 240, y - 22, 22, 22, 6); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = r.isPlayer ? '#ffd60a' : '#fff';
    ctx.font = `${r.isPlayer ? '900' : '700'} 25px system-ui, sans-serif`;
    ctx.fillText(`${i + 1}.  ${r.name}`, VIEW_W / 2 - 204, y);
    ctx.textAlign = 'right';
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(r.finished ? formatTime(r.finishTime) : `LAP ${Math.min(r.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, VIEW_W / 2 + 240, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00f5d4';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS R TO RACE AGAIN', VIEW_W / 2, 562);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10,12,30,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('Press P to keep racing', VIEW_W / 2, VIEW_H / 2 + 48);
}
