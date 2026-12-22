// Canvas renderer: sunset sky, pseudo 3D road with curves and hills,
// roadside sprites, rival karts, item boxes, slicks, orbs and the player kart.
import { SEG_LEN, ROAD_W, findSegment } from './track.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const CAMERA_H = 1080;
const CAMERA_DEPTH = 0.84;
export const PLAYER_Z = CAMERA_H * CAMERA_DEPTH;
const DRAW_DIST = 150;
const FOG_DENSITY = 4.2;

const COLORS = {
  light: { road: '#4a4e69', grass: '#1d7874', rumble: '#f2f2f2', lane: '#e8e8f0' },
  dark: { road: '#43465f', grass: '#1a6b68', rumble: '#d90429', lane: null },
  sand: '#e9c46a',
  shortcut: '#ffb703',
  pad: '#00f5d4',
};

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + p.screen.scale * p.camera.x * width / 2);
  p.screen.y = Math.round(height / 2 - p.screen.scale * p.camera.y * height / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * width / 2);
}

function wrapDelta(length, from, to) {
  let d = (to - from) % length;
  if (d > length / 2) d -= length;
  if (d < -length / 2) d += length;
  return d;
}

export function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.62);
  grad.addColorStop(0, '#2b2d5c');
  grad.addColorStop(0.45, '#7b2d8b');
  grad.addColorStop(0.78, '#e4572e');
  grad.addColorStop(1, '#f2a65a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun low over the bay.
  const sunX = VIEW_W * 0.72 - state.skyOffset * 0.4;
  const sunGrad = ctx.createRadialGradient(sunX, 300, 10, sunX, 300, 190);
  sunGrad.addColorStop(0, 'rgba(255,214,120,0.95)');
  sunGrad.addColorStop(0.35, 'rgba(255,150,80,0.55)');
  sunGrad.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(sunX - 200, 90, 400, 420);
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(sunX, 300, 58, 0, Math.PI * 2); ctx.fill();
  // Clouds drift with the curves.
  ctx.fillStyle = 'rgba(255,190,170,0.5)';
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 263 - state.skyOffset * (0.25 + i * 0.05)) % (VIEW_W + 320) + VIEW_W + 320) % (VIEW_W + 320) - 160;
    const cy = 52 + (i % 4) * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 86, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52, cy + 8, 60, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mountain silhouettes and the sea.
  ctx.fillStyle = '#3a2e5c';
  ctx.beginPath();
  ctx.moveTo(0, 392);
  for (let x = 0; x <= VIEW_W; x += 140) {
    const peak = 392 - 34 - Math.abs(Math.sin((x + state.skyOffset * 0.8) * 0.008)) * 58;
    ctx.lineTo(x + 70, peak);
    ctx.lineTo(x + 140, 392);
  }
  ctx.lineTo(VIEW_W, 430); ctx.lineTo(0, 430); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#17635f';
  ctx.fillRect(0, 398, VIEW_W, VIEW_H - 398);
}

function renderSegment(ctx, seg) {
  const c = COLORS[seg.color];
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const r1 = p1.w / 7, r2 = p2.w / 7;
  const l1 = p1.w / 40, l2 = p2.w / 40;
  ctx.fillStyle = c.grass;
  ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
  // Sandy shoulder inside the rumble strips.
  polygon(ctx, p1.x - p1.w - r1 * 2.2, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2 * 2.2, p2.y, COLORS.sand);
  polygon(ctx, p1.x + p1.w, p1.y, p1.x + p1.w + r1 * 2.2, p1.y, p2.x + p2.w + r2 * 2.2, p2.y, p2.x + p2.w, p2.y, COLORS.sand);
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, c.rumble);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, c.rumble);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, c.road);
  if (seg.shortcut) {
    // Glowing ember lane hugging the inside of the cliff drop.
    polygon(ctx, p1.x - p1.w * 0.98, p1.y, p1.x - p1.w * 0.48, p1.y,
      p2.x - p2.w * 0.48, p2.y, p2.x - p2.w * 0.98, p2.y, 'rgba(255,140,0,0.55)');
  }
  if (seg.boostPad) {
    polygon(ctx, p1.x - p1.w * 0.62, p1.y, p1.x + p1.w * 0.62, p1.y,
      p2.x + p2.w * 0.62, p2.y, p2.x - p2.w * 0.62, p2.y, 'rgba(0,245,212,0.5)');
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const midY = (p1.y + p2.y) / 2, midX = (p1.x + p2.x) / 2, mw = (p1.w + p2.w) / 2;
    ctx.beginPath();
    ctx.moveTo(midX - mw * 0.4, midY);
    ctx.lineTo(midX, midY - Math.max(2, (p1.y - p2.y) * 0.8));
    ctx.lineTo(midX + mw * 0.4, midY);
    ctx.lineTo(midX, midY + Math.max(1, (p1.y - p2.y) * 0.25));
    ctx.closePath(); ctx.fill();
  }
  if (seg.index === 0 || seg.index === 1) {
    // Chequered start and finish line.
    const rows = 2, cols = 10;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        if ((r + col) % 2) continue;
        const t0 = r / rows, t1 = (r + 1) / rows;
        const yA = p1.y + (p2.y - p1.y) * t0, yB = p1.y + (p2.y - p1.y) * t1;
        const xA = p1.x + (p2.x - p1.x) * t0, xB = p1.x + (p2.x - p1.x) * t1;
        const wA = p1.w + (p2.w - p1.w) * t0, wB = p1.w + (p2.w - p1.w) * t1;
        const f0 = -1 + (col / cols) * 2, f1 = -1 + ((col + 1) / cols) * 2;
        ctx.fillStyle = '#14141c';
        ctx.beginPath();
        ctx.moveTo(xA + wA * f0, yA); ctx.lineTo(xA + wA * f1, yA);
        ctx.lineTo(xB + wB * f1, yB); ctx.lineTo(xB + wB * f0, yB);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(p1.x - p1.w, p2.y, p1.w * 2, Math.max(1, (p1.y - p2.y) / 2));
  }
  if (c.lane && !seg.boostPad) {
    for (const f of [-0.34, 0.34]) {
      polygon(ctx, p1.x + p1.w * f - l1 / 2, p1.y, p1.x + p1.w * f + l1 / 2, p1.y,
        p2.x + p2.w * f + l2 / 2, p2.y, p2.x + p2.w * f - l2 / 2, p2.y, c.lane);
    }
  }
  if (seg.fog > 0.01) {
    ctx.fillStyle = `rgba(242,166,90,${seg.fog})`;
    ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
  }
}

export function drawKart(ctx, x, y, w, racer, opts = {}) {
  const h = w * 0.78;
  const spin = racer.spinT > 0 ? Math.sin(racer.spinT * 14) * 0.5 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((opts.lean || 0) + spin);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, h * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  // Boost flames.
  if (racer.boostT > 0) {
    for (const s of [-1, 1]) {
      const fl = w * (0.34 + Math.random() * 0.22);
      const grad = ctx.createLinearGradient(s * w * 0.2, -h * 0.18, s * w * 0.2, -h * 0.18 + fl);
      grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.5, '#ff8500'); grad.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(s * w * 0.2 - w * 0.09, -h * 0.2);
      ctx.lineTo(s * w * 0.2 + w * 0.09, -h * 0.2);
      ctx.lineTo(s * w * 0.2, -h * 0.2 + fl);
      ctx.closePath(); ctx.fill();
    }
  }
  // Wheels.
  ctx.fillStyle = '#14141c';
  for (const [wx, wy, ww, wh] of [[-0.5, -0.34, 0.2, 0.36], [0.3, -0.34, 0.2, 0.36], [-0.44, -0.62, 0.15, 0.26], [0.29, -0.62, 0.15, 0.26]]) {
    ctx.beginPath();
    ctx.roundRect(wx * w, wy * h, ww * w, wh * h, w * 0.05);
    ctx.fill();
    ctx.fillStyle = '#8d99ae';
    ctx.beginPath(); ctx.arc((wx + ww / 2) * w, (wy + wh / 2) * h, ww * w * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14141c';
  }
  // Body and nose.
  ctx.fillStyle = racer.color;
  ctx.beginPath();
  ctx.roundRect(-w * 0.42, -h * 0.52, w * 0.84, h * 0.4, w * 0.12);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -h * 0.52); ctx.lineTo(w * 0.3, -h * 0.52);
  ctx.lineTo(w * 0.18, -h * 0.78); ctx.lineTo(-w * 0.18, -h * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-w * 0.07, -h * 0.78, w * 0.14, h * 0.62);
  // Spoiler.
  ctx.fillStyle = '#22223b';
  ctx.fillRect(-w * 0.46, -h * 0.66, w * 0.92, h * 0.09);
  ctx.fillRect(-w * 0.3, -h * 0.57, w * 0.08, h * 0.12);
  ctx.fillRect(w * 0.22, -h * 0.57, w * 0.08, h * 0.12);
  // Driver: suit, helmet, visor.
  ctx.fillStyle = '#22223b';
  ctx.beginPath(); ctx.roundRect(-w * 0.2, -h * 0.86, w * 0.4, h * 0.34, w * 0.1); ctx.fill();
  ctx.fillStyle = racer.color;
  ctx.beginPath(); ctx.arc(0, -h * 0.92, w * 0.21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(0, -h * 0.92, w * 0.21, Math.PI * 1.15, Math.PI * 1.85); ctx.lineTo(0, -h * 0.92); ctx.fill();
  ctx.fillStyle = '#101018';
  ctx.beginPath(); ctx.roundRect(-w * 0.17, -h * 0.99, w * 0.34, h * 0.11, w * 0.05); ctx.fill();
  // Shield bubble.
  if (racer.shieldT > 0) {
    ctx.strokeStyle = 'rgba(120,220,255,0.9)';
    ctx.fillStyle = 'rgba(120,220,255,0.16)';
    ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.beginPath(); ctx.arc(0, -h * 0.5, w * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  if (opts.label && w > 46) {
    ctx.font = `700 ${Math.min(20, Math.max(11, w * 0.13))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,10,20,0.55)';
    const tw = ctx.measureText(racer.name).width + 14;
    const lh = Math.min(28, Math.max(18, w * 0.2));
    ctx.beginPath(); ctx.roundRect(x - tw / 2, y - h - lh - 6, tw, lh, 6); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(racer.name, x, y - h - 6 - lh * 0.24);
  }
}

function drawSprite(ctx, kind, x, y, scale) {
  const s = scale * VIEW_W * 0.5;
  if (kind === 'palm') {
    const h = s * 0.34;
    ctx.strokeStyle = '#6f4e37'; ctx.lineWidth = Math.max(1.5, s * 0.012); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + h * 0.12, y - h * 0.6, x + h * 0.3, y - h); ctx.stroke();
    ctx.strokeStyle = '#2a9d5c';
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.08 + i * 0.17);
      ctx.beginPath();
      ctx.moveTo(x + h * 0.3, y - h);
      ctx.quadraticCurveTo(x + h * 0.3 + Math.cos(a) * h * 0.42, y - h - Math.sin(a) * h * 0.34,
        x + h * 0.3 + Math.cos(a) * h * 0.62, y - h - Math.sin(a) * h * 0.12 + h * 0.14);
      ctx.stroke();
    }
  } else if (kind === 'lamp') {
    const h = s * 0.27;
    ctx.strokeStyle = '#22223b'; ctx.lineWidth = Math.max(1.5, s * 0.008);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    const glow = ctx.createRadialGradient(x, y - h, 1, x, y - h, h * 0.4);
    glow.addColorStop(0, 'rgba(255,220,130,0.95)'); glow.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y - h, h * 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'sign') {
    const w = s * 0.17, h = s * 0.11;
    ctx.fillStyle = '#5a4632';
    ctx.fillRect(x - w * 0.05, y - h, w * 0.1, h);
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h * 1.9, w, h * 0.95, 4); ctx.fill();
    ctx.fillStyle = '#22223b';
    ctx.font = `800 ${Math.max(8, h * 0.62)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('»»', x, y - h * 1.22);
  } else if (kind === 'rock') {
    const w = s * 0.22, h = s * 0.12;
    ctx.fillStyle = '#6d6875';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w * 0.2, y - h); ctx.lineTo(x + w * 0.25, y - h * 0.8);
    ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8d8597';
    ctx.beginPath(); ctx.moveTo(x - w * 0.2, y - h); ctx.lineTo(x + w * 0.05, y); ctx.lineTo(x - w / 2, y); ctx.closePath(); ctx.fill();
  } else if (kind === 'crane') {
    const h = s * 0.42;
    ctx.strokeStyle = '#28304a'; ctx.lineWidth = Math.max(2, s * 0.01);
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.lineTo(x + h * 0.75, y - h);
    ctx.moveTo(x, y - h * 0.7); ctx.lineTo(x + h * 0.75, y - h);
    ctx.moveTo(x + h * 0.6, y - h); ctx.lineTo(x + h * 0.6, y - h * 0.55);
    ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.fillRect(x + h * 0.48, y - h * 0.55, h * 0.24, h * 0.16);
  } else if (kind === 'gantry') {
    // Start gantry spans the whole road; drawn from the segment view instead.
  }
}

function drawGantry(ctx, seg) {
  const p = seg.p1.screen;
  const postH = p.w * 0.62;
  ctx.fillStyle = '#22223b';
  ctx.fillRect(p.x - p.w - 8, p.y - postH, Math.max(4, p.w * 0.045), postH);
  ctx.fillRect(p.x + p.w + 4, p.y - postH, Math.max(4, p.w * 0.045), postH);
  const bw = p.w * 2.2, bh = Math.max(14, p.w * 0.17);
  ctx.fillStyle = '#14141c';
  ctx.beginPath(); ctx.roundRect(p.x - bw / 2, p.y - postH - bh * 0.4, bw, bh, 6); ctx.fill();
  // Chequered trim.
  const cell = bh / 2;
  for (let i = 0; i < Math.floor(bw / cell); i++) {
    if (i % 2) continue;
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(p.x - bw / 2 + i * cell, p.y - postH - bh * 0.4, cell, cell / 1.6);
  }
  ctx.fillStyle = '#ffd60a';
  ctx.font = `900 ${Math.max(11, bh * 0.52)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('EMBER BAY · FINISH', p.x, p.y - postH + bh * 0.34);
}

function drawItemBox(ctx, x, y, size, time) {
  const bob = Math.sin(time * 3 + x * 0.01) * size * 0.08;
  ctx.save();
  ctx.translate(x, y - size * 0.75 + bob);
  ctx.rotate(Math.sin(time * 2.2) * 0.14);
  const grad = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#ff5d8f'); grad.addColorStop(0.5, '#ffb703'); grad.addColorStop(1, '#00c2ff');
  ctx.fillStyle = grad;
  ctx.shadowColor = 'rgba(255,190,60,0.9)';
  ctx.shadowBlur = size * 0.35;
  ctx.beginPath(); ctx.roundRect(-size / 2, -size / 2, size, size, size * 0.18); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.beginPath(); ctx.roundRect(-size / 2, -size / 2, size, size, size * 0.18); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${size * 0.68}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('?', 0, size * 0.25);
  ctx.restore();
}

export function renderRace(ctx, state) {
  const { track, racers } = state;
  const player = racers[0];
  drawSky(ctx, state);

  const position = ((player.z - PLAYER_Z) % track.length + track.length) % track.length;
  const baseSeg = findSegment(track, position);
  const basePercent = (((position % SEG_LEN) + SEG_LEN) % SEG_LEN) / SEG_LEN;
  const playerSeg = findSegment(track, player.z);
  const playerPercent = (((player.z % SEG_LEN) + SEG_LEN) % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPercent;

  let maxy = VIEW_H;
  let x = 0;
  let dx = -(baseSeg.curve * basePercent);
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = track.segments[(baseSeg.index + n) % track.count];
    seg.looped = seg.index < baseSeg.index;
    seg.fog = Math.min(0.92, Math.pow(n / DRAW_DIST, 2) * FOG_DENSITY * 0.28);
    seg.clip = maxy;
    const camZ = position - (seg.looped ? track.length : 0);
    project(seg.p1, player.x * ROAD_W - x, playerY + CAMERA_H, camZ, VIEW_W, VIEW_H);
    project(seg.p2, player.x * ROAD_W - x - dx, playerY + CAMERA_H, camZ, VIEW_W, VIEW_H);
    seg.viewX = x;
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) {
      seg.visible = false;
      continue;
    }
    seg.visible = true;
    renderSegment(ctx, seg);
    maxy = seg.p1.screen.y;
  }

  // Entities sorted far to near, placed by their segment's projected view.
  const entities = [];
  const addEntity = (kind, z, ex, data) => {
    const dz = wrapDelta(track.length, player.z, z);
    if (dz > -SEG_LEN * 1.5 && dz < DRAW_DIST * SEG_LEN * 0.92) entities.push({ kind, z, x: ex, dz, data });
  };
  for (const seg of track.segments) {
    const dz = wrapDelta(track.length, player.z, seg.index * SEG_LEN);
    if (dz < 0 || dz > DRAW_DIST * SEG_LEN * 0.92) continue;
    for (const sprite of seg.sprites) addEntity('sprite', seg.index * SEG_LEN, sprite.offset, sprite.kind);
    for (const box of seg.itemBoxes) if (box.taken <= 0) addEntity('box', seg.index * SEG_LEN + SEG_LEN / 2, box.offset, null);
    if (seg.index === 14) addEntity('gantry', seg.index * SEG_LEN, 0, seg);
  }
  for (const r of racers.slice(1)) addEntity('kart', r.z, r.x, r);
  for (const slick of state.slicks) addEntity('slick', slick.z, slick.x, slick);
  for (const orb of state.orbs) addEntity('orb', orb.z, orb.x, orb);
  entities.sort((a, b) => b.dz - a.dz);

  for (const e of entities) {
    const seg = findSegment(track, e.z);
    if (!seg.visible && e.dz > SEG_LEN * 2) continue;
    const p1 = seg.p1.screen, p2 = seg.p2.screen;
    const pct = (((e.z % SEG_LEN) + SEG_LEN) % SEG_LEN) / SEG_LEN;
    const roadX = p1.x + (p2.x - p1.x) * pct;
    const roadY = p1.y + (p2.y - p1.y) * pct;
    const roadW = p1.w + (p2.w - p1.w) * pct;
    if (roadY > seg.clip + 4 && e.dz > SEG_LEN) continue;
    const ex = roadX + e.x * roadW;
    if (e.kind === 'sprite') drawSprite(ctx, e.data, ex, roadY, roadW / ROAD_W);
    else if (e.kind === 'gantry') drawGantry(ctx, seg);
    else if (e.kind === 'box') drawItemBox(ctx, ex, roadY, Math.max(10, roadW * 0.19), state.time);
    else if (e.kind === 'kart') drawKart(ctx, ex, roadY, Math.max(8, roadW * 0.36), e.data, { label: true, lean: e.data.steerVis * 0.08 });
    else if (e.kind === 'slick') {
      ctx.fillStyle = 'rgba(16,16,28,0.88)';
      ctx.beginPath(); ctx.ellipse(ex, roadY, roadW * 0.2, roadW * 0.045, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(150,120,255,0.5)';
      ctx.beginPath(); ctx.ellipse(ex - roadW * 0.05, roadY - 2, roadW * 0.09, roadW * 0.018, 0, 0, Math.PI * 2); ctx.fill();
    } else if (e.kind === 'orb') {
      const r = Math.max(6, roadW * 0.13);
      const glow = ctx.createRadialGradient(ex, roadY - r * 1.6, 1, ex, roadY - r * 1.6, r * 2.4);
      glow.addColorStop(0, 'rgba(255,255,190,1)');
      glow.addColorStop(0.4, 'rgba(255,170,0,0.85)');
      glow.addColorStop(1, 'rgba(255,120,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(ex, roadY - r * 1.6, r * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff7cc';
      ctx.font = `900 ${r * 1.7}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('✦', ex, roadY - r * 1.05);
    }
  }

  // Drift smoke and sparks under the player kart.
  for (const p of state.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Speed lines while boosting.
  if (player.boostT > 0 && state.mode === 'race') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + state.time * 2;
      const r0 = 330 + (i % 3) * 60, r1 = r0 + 90;
      ctx.beginPath();
      ctx.moveTo(VIEW_W / 2 + Math.cos(a) * r0, VIEW_H / 2 + Math.sin(a) * r0 * 0.62);
      ctx.lineTo(VIEW_W / 2 + Math.cos(a) * r1, VIEW_H / 2 + Math.sin(a) * r1 * 0.62);
      ctx.stroke();
    }
  }

  const bounce = Math.sin(state.time * 26) * (player.speed / (SEG_LEN * 62)) * 3;
  const kartX = VIEW_W / 2 + player.steerVis * 46;
  const kartY = VIEW_H - 26 + bounce;
  drawKart(ctx, kartX, kartY, 300, player, { lean: player.steerVis * 0.07 });
  if (player.driftCharge > 0.12) {
    ctx.fillStyle = player.driftCharge > 0.55 ? '#00f5d4' : '#ffd60a';
    ctx.beginPath(); ctx.roundRect(kartX - 90, kartY + 8, 180 * Math.min(1, player.driftCharge / 1.1), 9, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.strokeRect(kartX - 90, kartY + 8, 180, 9);
  }
}
