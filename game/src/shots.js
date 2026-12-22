// Deterministic screenshot scenes (?shot=race|grid|items|finish): the same
// race state, items and rendering the player gets, posed for the camera.
import { SEG_LEN } from './track.js';
import { MAX_SPEED } from './physics.js';

function place(state, racer, segIndex, x, progressOffset, speedRatio) {
  const track = state.track;
  racer.z = ((segIndex * SEG_LEN) % track.length + track.length) % track.length;
  racer.x = x;
  racer.speed = MAX_SPEED * speedRatio;
  racer.progress = state.racers[0].progress + progressOffset;
}

export function applyShot(state, name) {
  const [player, ...rivals] = state.racers;
  state.shot = name;
  if (name === 'grid') {
    state.mode = 'countdown';
    state.countdown = 2.4;
    state.time = 0;
    return;
  }
  if (name === 'race') {
    state.mode = 'race';
    state.time = 52.36;
    player.lap = 2;
    player.bestLap = 27.64;
    player.progress = state.track.length + 138 * SEG_LEN;
    player.item = 'boost';
    player.boostT = 1.2;
    place(state, player, 138, -0.18, 0, 1.16);
    const ahead = [[15, 0.1], [9, -0.5], [5, 0.42]];
    rivals.forEach((r, i) => {
      r.lap = 2;
      if (i < ahead.length) place(state, r, 138 + ahead[i][0], ahead[i][1], ahead[i][0] * SEG_LEN, 0.97);
      else place(state, r, 138 - (i - 2) * 7, i % 2 ? 0.5 : -0.55, -(i - 2) * 7 * SEG_LEN, 0.95);
    });
    state.message = 'LAP 2/3 · BOOST READY';
    state.messageT = 99;
    return;
  }
  if (name === 'items') {
    state.mode = 'race';
    state.time = 78.54;
    player.lap = 3;
    player.bestLap = 26.97;
    player.progress = state.track.length * 2 + 144 * SEG_LEN;
    player.shieldT = 6;
    place(state, player, 144, 0.1, 0, 0.98);
    rivals.forEach((r, i) => {
      r.lap = 3;
      if (i === 0) place(state, r, 155, -0.2, 11 * SEG_LEN, 0.96);
      else if (i === 1) place(state, r, 150, 0.55, 6 * SEG_LEN, 0.95);
      else place(state, r, 144 - (i - 1) * 8, i % 2 ? -0.5 : 0.45, -(i - 1) * 8 * SEG_LEN, 0.94);
    });
    state.orbs.push({ z: 149 * SEG_LEN, x: 0.05, target: rivals[0], life: 9 });
    state.slicks.push({ z: 141 * SEG_LEN, x: -0.45, life: 14 });
    state.message = 'FINAL LAP · SHIELD UP';
    state.messageT = 99;
    return;
  }
  if (name === 'finish') {
    state.mode = 'finished';
    state.time = 84.42;
    player.lap = 4;
    player.finished = true;
    player.finishTime = 84.42;
    player.bestLap = 26.97;
    player.progress = state.track.length * 3 + 6 * SEG_LEN;
    player.boostT = 0.8;
    place(state, player, 956, 0, 0, 1.05);
    rivals.forEach((r, i) => {
      r.lap = 3;
      r.finished = i < 2;
      r.finishTime = 85.1 + i * 1.84;
      place(state, r, 956 + 7 + i * 6, i % 2 ? 0.48 : -0.42, -(i + 1) * 9 * SEG_LEN, 0.94);
    });
    const colors = ['#ffd60a', '#00f5d4', '#ff5d8f', '#8be9ff', '#f2a65a'];
    for (let i = 0; i < 130; i++) {
      state.particles.push({
        x: (i * 173) % 1280,
        y: (i * 97) % 430 + 30,
        size: 3 + (i % 4),
        life: 1,
        vx: 0, vy: 0,
        color: colors[i % colors.length],
      });
    }
    state.message = '';
    state.messageT = 0;
  }
}
