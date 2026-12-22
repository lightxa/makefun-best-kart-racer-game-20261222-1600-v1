// Ember Bay Kart Club: game loop and race state. Three laps against seven
// rivals, item boxes with comeback weighting, drift boost, an ember
// shortcut lane, and a finish you can cross first.
import { buildTrack, findSegment } from './track.js';
import { createRacers, updateRace, usePlayerItem, ITEMS, MAX_SPEED } from './physics.js';
import { renderRace, VIEW_W, VIEW_H } from './render.js';
import { drawHud, drawTitle, drawCountdown, drawFinish, drawPause } from './hud.js';
import { createInput } from './input.js';
import { KartAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = new KartAudio();

function freshState() {
  const track = buildTrack();
  return {
    track,
    racers: createRacers(track),
    slicks: [],
    orbs: [],
    particles: [],
    mode: 'title',
    time: 0,
    wallTime: 0,
    countdown: 3.6,
    countdownBeep: 4,
    message: '',
    messageT: 0,
    skyOffset: 0,
    lapStart: 0,
    shot: null,
  };
}

let state = freshState();
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) applyShot(state, shotName);

function say(text) { status.textContent = text; }
function announce(text, seconds = 2.2) {
  state.message = text;
  state.messageT = seconds;
  say(text);
}

function startRace() {
  const shot = state.shot;
  state = freshState();
  state.shot = shot;
  state.mode = 'countdown';
  audio.unlock();
  say('Countdown. Hold up to launch.');
}

const input = createInput(canvas, (action) => {
  audio.unlock();
  if (state.shot) return;
  if (action === 'confirm' || action === 'pointer') {
    if (state.mode === 'title' || state.mode === 'finished') startRace();
  }
  if (action === 'restart' && state.mode !== 'title') startRace();
  if (action === 'pause') {
    if (state.mode === 'race') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'race';
  }
  if (action === 'item' && state.mode === 'race') {
    const events = {};
    if (usePlayerItem(state, events)) handleEvents(events);
  }
});

function handleEvents(events) {
  const player = state.racers[0];
  if (events.pickup) { announce(`${ITEMS[events.pickup].label}!`, 1.8); audio.pickup(); }
  if (events.boost) { announce('EMBER BOOST!', 1.4); audio.boost(); }
  if (events.driftBoost) { announce('DRIFT BOOST!', 1.2); audio.boost(); }
  if (events.padBoost) audio.boost();
  if (events.shield) { announce('BUBBLE SHIELD UP', 1.6); audio.shield(); }
  if (events.oil) announce('OIL SLICK DROPPED', 1.6);
  if (events.orb) announce('SPARK ORB AWAY!', 1.6);
  if (events.orbHit) announce(`${events.orbHit} SPUN OUT!`, 1.8);
  if (events.spun) { announce('SPUN OUT!', 1.8); audio.spin(); }
  if (events.shieldBlock) { announce('SHIELD SAVED YOU!', 1.8); audio.shield(); }
  if (events.bump) audio.blip(120, 0.08, 'square', 0.04);
  if (events.finalLap) announce('FINAL LAP!', 2.6);
  if (events.playerFinished) {
    state.mode = 'finished';
    audio.finish();
    say('Race finished.');
  }
  if (events.drift && Math.random() < 0.65) {
    const charge = player.driftCharge;
    state.particles.push({
      x: VIEW_W / 2 + player.steerVis * 46 + (Math.random() - 0.5) * 190,
      y: VIEW_H - 34 + Math.random() * 14,
      size: 4 + Math.random() * 9,
      life: 0.55,
      vx: -player.steerVis * 130 + (Math.random() - 0.5) * 60,
      vy: 40 + Math.random() * 60,
      color: charge > 0.55 ? 'rgba(0,245,212,0.85)' : 'rgba(240,240,245,0.7)',
    });
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.wallTime += dt;
  if (state.messageT > 0 && !state.shot) state.messageT -= dt;

  if (!state.shot) {
    if (state.mode === 'countdown') {
      state.countdown -= dt;
      const beep = Math.ceil(state.countdown);
      if (beep !== state.countdownBeep && beep >= 0) {
        state.countdownBeep = beep;
        audio.countdown(beep === 0);
      }
      if (state.countdown <= -0.55) {
        state.mode = 'race';
        state.lapStart = 0;
        announce('GO!', 1.1);
      }
    } else if (state.mode === 'race') {
      state.time += dt;
      const player = state.racers[0];
      const lapBefore = player.lap;
      const events = {};
      updateRace(state, dt, input, events);
      handleEvents(events);
      if (player.lap !== lapBefore && player.lap > 1 && !player.finished) {
        const lapTime = state.time - state.lapStart;
        if (!player.bestLap || lapTime < player.bestLap) player.bestLap = lapTime;
        state.lapStart = state.time;
        if (player.lap < 3) announce(`LAP ${player.lap}/3`, 2);
      }
      const seg = findSegment(state.track, player.z);
      state.skyOffset += seg.curve * (player.speed / MAX_SPEED) * dt * 26;
      audio.engine(player.speed / MAX_SPEED, player.boostT > 0);
    } else if (state.mode === 'finished') {
      // Rivals keep rolling home behind the results.
      const events = {};
      updateRace(state, dt * 0.6, { left: false, right: false, up: false, down: false, drift: false, mouseDown: false, mouseSteer: 0 }, events);
      audio.engine(0.12, false);
    }
    for (const p of state.particles) {
      p.x += (p.vx || 0) * dt;
      p.y += (p.vy || 0) * dt;
      p.life -= dt * 1.5;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
  }

  renderRace(ctx, state);
  if (state.mode !== 'title') drawHud(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'countdown') drawCountdown(ctx, state);
  if (state.mode === 'finished') drawFinish(ctx, state);
  if (state.mode === 'paused') drawPause(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
say('Ember Bay Kart Club. Click or press Enter to race.');
