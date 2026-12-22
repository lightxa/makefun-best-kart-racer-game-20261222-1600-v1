// Ember Bay circuit: a closed loop of road segments with curves, hills,
// item boxes, boost pads and a narrow ember shortcut lane.
export const SEG_LEN = 200;
export const RUMBLE = 3;
export const ROAD_W = 2100;
export const LANES = 3;

const CURVE = { none: 0, easy: 2, med: 4, hard: 6 };
const HILL = { none: 0, low: 20, med: 40, high: 60 };

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { y: lastY(segments), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],
    itemBoxes: [],
    boostPad: false,
    shortcut: false,
    color: Math.floor(n / RUMBLE) % 2 ? 'dark' : 'light',
    fog: 0,
    clip: 0,
    looped: false,
  });
}

function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }

function addRoad(segments, enter, hold, leave, curve, y) {
  const startY = lastY(segments);
  const endY = startY + y * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(segments, easeInOut(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++) addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

function addSprite(segments, n, kind, offset) {
  segments[n % segments.length].sprites.push({ kind, offset });
}

export function buildTrack() {
  const segments = [];
  addRoad(segments, 25, 25, 25, CURVE.none, HILL.none);       // start straight
  addRoad(segments, 30, 30, 30, CURVE.easy, HILL.low);        // harbour sweep
  addRoad(segments, 30, 30, 30, -CURVE.med, HILL.med);        // lighthouse climb
  addRoad(segments, 25, 25, 25, CURVE.none, -HILL.low);       // item straight
  addRoad(segments, 35, 35, 35, CURVE.hard, HILL.none);      // ember hairpin
  addRoad(segments, 30, 30, 30, -CURVE.easy, -HILL.med);      // downhill esses
  addRoad(segments, 30, 30, 30, -CURVE.med, HILL.low);        // market bend
  addRoad(segments, 25, 25, 25, CURVE.easy, HILL.high);       // cliff rise
  addRoad(segments, 30, 30, 30, CURVE.none, -HILL.high);      // shortcut drop
  addRoad(segments, 35, 35, 35, -CURVE.hard, HILL.none);      // final left
  addRoad(segments, 25, 25, 25, CURVE.none, HILL.none);       // run to the line

  // Flatten the join so the loop closes at the start height.
  const total = segments.length;
  for (let n = 0; n < RUMBLE * 2; n++) {
    segments[n].p1.world.y = 0;
    segments[n].p2.world.y = 0;
  }
  segments[total - 1].p2.world.y = 0;

  // Roadside dressing: palms, lamps, signs, rocks, harbour cranes.
  for (let n = 8; n < total; n += 6) {
    addSprite(segments, n, n % 18 === 2 ? 'lamp' : 'palm', -2.4 - (n % 5) * 0.25);
    addSprite(segments, n + 3, n % 24 === 9 ? 'sign' : 'palm', 2.5 + (n % 4) * 0.3);
  }
  for (let n = 40; n < total; n += 47) addSprite(segments, n, 'crane', -4.2);
  for (let n = 90; n < total; n += 61) addSprite(segments, n, 'rock', 3.4);
  addSprite(segments, 14, 'gantry', 0);

  // Item box rows across the road, three times a lap.
  for (const base of [150, 420, 700]) {
    for (const offset of [-0.55, 0, 0.55]) {
      segments[base % total].itemBoxes.push({ offset, taken: 0 });
    }
  }
  // Boost pads on the exits of slow corners.
  for (const base of [238, 512, 812]) {
    for (let n = 0; n < 4; n++) segments[(base + n) % total].boostPad = true;
  }
  // The ember shortcut: a glowing narrow lane on the cliff drop. Hold the
  // inside line through it and the lane itself throws you forward.
  for (let n = 640; n < 700; n++) segments[n % total].shortcut = true;

  return { segments, length: total * SEG_LEN, count: total };
}

export function findSegment(track, z) {
  const wrapped = ((z % track.length) + track.length) % track.length;
  return track.segments[Math.floor(wrapped / SEG_LEN) % track.count];
}

export const TRACK_NAME = 'Ember Bay Circuit';
export const TOTAL_LAPS = 3;
