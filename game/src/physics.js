// Race simulation: the player's kart, seven AI rivals with rubber banding,
// drift boost, item boxes, comeback items, oil slicks and spark orbs.
import { SEG_LEN, findSegment, TOTAL_LAPS } from './track.js';

export const MAX_SPEED = SEG_LEN * 62;
export const ITEMS = {
  boost: { label: 'EMBER BOOST', icon: '»' },
  shield: { label: 'BUBBLE SHIELD', icon: '◎' },
  oil: { label: 'OIL SLICK', icon: '●' },
  orb: { label: 'SPARK ORB', icon: '✦' },
};

const RIVALS = [
  { name: 'MIRA', color: '#e5484d', skill: 0.985 },
  { name: 'JUNO', color: '#f5a524', skill: 0.972 },
  { name: 'PIP', color: '#30a46c', skill: 0.96 },
  { name: 'SABLE', color: '#8e4ec6', skill: 0.95 },
  { name: 'ORIN', color: '#0091ff', skill: 0.94 },
  { name: 'TESS', color: '#e93d82', skill: 0.928 },
  { name: 'BRAM', color: '#12a594', skill: 0.915 },
];

export function createRacers(track) {
  const racers = [{
    name: 'YOU', color: '#ffd60a', isPlayer: true,
    x: -0.35, z: 0, speed: 0, lap: 1, progress: 0,
    item: null, boostT: 0, shieldT: 0, spinT: 0, driftCharge: 0,
    finished: false, finishTime: 0, steerVis: 0, offroad: false,
  }];
  RIVALS.forEach((r, i) => {
    // Fastest rivals start on the front row, furthest from the player.
    const row = 3 - Math.floor(i / 2);
    racers.push({
      name: r.name, color: r.color, isPlayer: false, skill: r.skill,
      x: i % 2 === 0 ? 0.35 : -0.35,
      z: (row + 1) * SEG_LEN * 4.6,
      speed: 0, lap: 1, progress: (row + 1) * SEG_LEN * 4.6,
      item: null, boostT: 0, shieldT: 0, spinT: 0, driftCharge: 0,
      finished: false, finishTime: 0, steerVis: 0, offroad: false,
      wobble: Math.random() * Math.PI * 2, itemTimer: 4 + Math.random() * 8,
    });
  });
  return racers;
}

export function rankRacers(racers) {
  return [...racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}

export function playerPosition(racers) {
  return rankRacers(racers).findIndex((r) => r.isPlayer) + 1;
}

// Comeback weighting: the further back you are, the stronger the item.
export function rollItem(position, fieldSize) {
  const back = (position - 1) / Math.max(1, fieldSize - 1);
  const table = [
    ['boost', 0.22 + back * 0.3],
    ['orb', 0.16 + back * 0.34],
    ['shield', 0.34 - back * 0.16],
    ['oil', 0.28 - back * 0.18],
  ];
  let roll = Math.random();
  for (const [name, weight] of table) {
    if (roll < weight) return name;
    roll -= weight;
  }
  return 'boost';
}

function wrapDelta(track, from, to) {
  let d = (to - from) % track.length;
  if (d > track.length / 2) d -= track.length;
  if (d < -track.length / 2) d += track.length;
  return d;
}

export function updateRace(state, dt, input, events) {
  const { track, racers, slicks, orbs } = state;
  const player = racers[0];
  const pos = playerPosition(racers);

  // --- player kart ---
  const seg = findSegment(track, player.z);
  const speedRatio = player.speed / MAX_SPEED;
  const steerPower = 2.1 * Math.min(1, speedRatio * 2.2);
  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  if (input.mouseDown) steer += Math.max(-1, Math.min(1, input.mouseSteer * 1.6));
  steer = Math.max(-1, Math.min(1, steer));
  player.steerVis += (steer - player.steerVis) * Math.min(1, dt * 10);

  const drifting = input.drift && steer !== 0 && speedRatio > 0.45 && player.spinT <= 0;
  if (drifting) {
    player.driftCharge = Math.min(1.6, player.driftCharge + dt);
    player.x += steer * dt * steerPower * 1.55;
    events.drift = true;
  } else {
    if (player.driftCharge > 0.55 && player.spinT <= 0) {
      player.boostT = Math.max(player.boostT, 0.7 + player.driftCharge * 0.55);
      events.driftBoost = true;
    }
    player.driftCharge = 0;
    player.x += steer * dt * steerPower;
  }
  // Centrifugal push on curves: the racing line is worth learning.
  player.x -= seg.curve * speedRatio * dt * 0.32;
  player.x = Math.max(-2.3, Math.min(2.3, player.x));
  player.offroad = Math.abs(player.x) > 1.05;

  const onShortcut = seg.shortcut && player.x < -0.45 && player.x > -1.0;
  if (seg.boostPad && Math.abs(player.x) < 0.8 && player.boostT < 0.4) {
    player.boostT = 0.85;
    events.padBoost = true;
  }
  if (onShortcut && speedRatio > 0.5) player.boostT = Math.max(player.boostT, 0.35);

  let top = MAX_SPEED * (player.boostT > 0 ? 1.34 : 1);
  if (player.offroad && !onShortcut) top = MAX_SPEED * 0.42;
  if (player.spinT > 0) top = MAX_SPEED * 0.12;
  if (input.up || input.mouseDown) player.speed += MAX_SPEED * 0.34 * dt;
  else player.speed -= MAX_SPEED * 0.22 * dt;
  if (input.down) player.speed -= MAX_SPEED * 0.85 * dt;
  player.speed -= player.speed * 0.16 * dt;
  player.speed = Math.max(0, Math.min(top, player.speed));
  if (player.boostT > 0) player.speed = Math.max(player.speed, MAX_SPEED * 1.12);

  advance(state, player, dt, events);

  // --- AI rivals ---
  for (const r of racers.slice(1)) {
    const rSeg = findSegment(track, r.z);
    const gap = r.progress - player.progress;
    // Rubber banding keeps the pack honest but beatable.
    let target = MAX_SPEED * r.skill;
    if (gap > SEG_LEN * 90) target *= 0.94;
    if (gap < -SEG_LEN * 90) target *= 1.045;
    if (r.boostT > 0) target = MAX_SPEED * 1.28;
    if (r.spinT > 0) target = MAX_SPEED * 0.1;
    target *= 1 - Math.min(0.24, Math.abs(rSeg.curve) * 0.028);
    r.speed += Math.max(-MAX_SPEED * dt, Math.min(MAX_SPEED * 0.3 * dt, target - r.speed));
    r.wobble += dt * 0.7;
    const line = Math.sin(r.wobble) * 0.45 - rSeg.curve * 0.06;
    r.steerVis = Math.max(-1, Math.min(1, (line - r.x) * 1.4));
    r.x += (line - r.x) * Math.min(1, dt * 1.6);
    if (rSeg.boostPad && Math.abs(r.x) < 0.8) r.boostT = Math.max(r.boostT, 0.7);
    r.offroad = Math.abs(r.x) > 1.05;
    r.itemTimer -= dt;
    if (r.itemTimer <= 0) {
      r.itemTimer = 6 + Math.random() * 9;
      if (Math.random() < 0.4) r.boostT = Math.max(r.boostT, 1.1);
      else if (Math.random() < 0.35) slicks.push({ z: r.z - SEG_LEN, x: r.x, life: 14 });
    }
    advance(state, r, dt, events);
  }

  // --- kart to kart bumps: a nudge, never a wall ---
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i], b = racers[j];
      const dz = wrapDelta(track, a.z, b.z);
      if (Math.abs(dz) < SEG_LEN * 0.85 && Math.abs(a.x - b.x) < 0.34) {
        const push = (a.x < b.x ? -1 : 1) * dt * 1.5;
        a.x += push; b.x -= push;
        const slower = Math.min(a.speed, b.speed);
        if (a.speed > slower) a.speed = slower + (a.speed - slower) * 0.6;
        if (b.speed > slower) b.speed = slower + (b.speed - slower) * 0.6;
        if (a.isPlayer || b.isPlayer) events.bump = true;
      }
    }
  }

  // --- item boxes ---
  for (const r of racers) {
    const s = findSegment(track, r.z);
    for (const box of s.itemBoxes) {
      if (box.taken > 0) continue;
      if (Math.abs(r.x - box.offset) < 0.42) {
        box.taken = 6;
        if (r.isPlayer && !r.item) {
          r.item = rollItem(pos, racers.length);
          events.pickup = r.item;
        } else if (!r.isPlayer) {
          r.itemTimer = Math.min(r.itemTimer, 1.5 + Math.random() * 2);
        }
      }
    }
  }
  for (const s of track.segments) for (const box of s.itemBoxes) if (box.taken > 0) box.taken -= dt;

  // --- oil slicks ---
  for (const slick of slicks) {
    slick.life -= dt;
    for (const r of racers) {
      if (r.spinT > 0) continue;
      const dz = wrapDelta(track, r.z, slick.z);
      if (Math.abs(dz) < SEG_LEN * 0.6 && Math.abs(r.x - slick.x) < 0.36 && r.speed > MAX_SPEED * 0.25) {
        if (r.shieldT > 0) { r.shieldT = 0; slick.life = 0; if (r.isPlayer) events.shieldBlock = true; }
        else {
          r.spinT = 1.15; // spins exactly once, then grip returns
          slick.life = 0;
          if (r.isPlayer) events.spun = true;
        }
      }
    }
  }
  state.slicks = slicks.filter((s) => s.life > 0);

  // --- spark orbs hunt the kart ahead of whoever fired them ---
  for (const orb of orbs) {
    orb.life -= dt;
    const target = orb.target;
    const dz = wrapDelta(track, orb.z, target.z);
    orb.z += MAX_SPEED * 1.45 * dt;
    orb.x += (target.x - orb.x) * Math.min(1, dt * 3.2);
    if (Math.abs(dz) < SEG_LEN * 0.7 && Math.abs(orb.x - target.x) < 0.5) {
      orb.life = 0;
      if (target.shieldT > 0) { target.shieldT = 0; if (target.isPlayer) events.shieldBlock = true; }
      else {
        target.spinT = 1.15;
        if (target.isPlayer) events.spun = true;
        else events.orbHit = target.name;
      }
    }
    if (dz < -SEG_LEN * 4) orb.life = 0;
  }
  state.orbs = orbs.filter((o) => o.life > 0);

  for (const r of racers) {
    if (r.boostT > 0) r.boostT -= dt;
    if (r.shieldT > 0) r.shieldT -= dt;
    if (r.spinT > 0) r.spinT -= dt;
  }
}

function advance(state, r, dt, events) {
  const { track } = state;
  const before = r.z;
  r.z += r.speed * dt;
  r.progress += r.speed * dt;
  if (r.z >= track.length) {
    r.z -= track.length;
    r.lap += 1;
    if (r.isPlayer) {
      if (r.lap === TOTAL_LAPS) events.finalLap = true;
      if (r.lap > TOTAL_LAPS && !r.finished) {
        r.finished = true;
        r.finishTime = state.time;
        events.playerFinished = true;
      }
    } else if (r.lap > TOTAL_LAPS && !r.finished) {
      r.finished = true;
      r.finishTime = state.time;
    }
  }
  void before;
}

export function usePlayerItem(state, events) {
  const player = state.racers[0];
  if (!player.item || player.spinT > 0) return false;
  const item = player.item;
  player.item = null;
  if (item === 'boost') { player.boostT = 1.9; events.boost = true; }
  if (item === 'shield') { player.shieldT = 9; events.shield = true; }
  if (item === 'oil') {
    state.slicks.push({ z: player.z - SEG_LEN * 1.2, x: player.x, life: 16 });
    events.oil = true;
  }
  if (item === 'orb') {
    const ranked = rankRacers(state.racers);
    const idx = ranked.findIndex((r) => r.isPlayer);
    const target = idx > 0 ? ranked[idx - 1] : ranked[ranked.length - 1];
    state.orbs.push({ z: player.z + SEG_LEN, x: player.x, target, life: 9 });
    events.orb = true;
  }
  return true;
}
