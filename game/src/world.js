// The escape itself: distance, the turkey's jump and slide, obstacles, corn, the farmer
// closing in behind, and the win / caught endings. Pure simulation — no drawing here,
// so the screenshot autopilot and the live game run exactly the same rules.
import { VIEW, TURKEY, RUN, ZONES, OBSTACLES, PICKUPS, STEP } from './config.js';
import { makeRng, pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_WIN = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_ZONE = 16;

export const KIND_OBSTACLE = 'obstacle';
export const KIND_CORN = 'corn';
export const KIND_GOLDEN = 'golden';
export const KIND_FEATHER = 'feather';

const ZONE_TABLE = [
  ['fence', 'haybale', 'knife'],
  ['fence', 'haybale', 'knife', 'branch'],
  ['fence', 'haybale', 'knife', 'branch', 'oven'],
];

/** A fresh run. `seed` fixes every spawn, so the same seed replays the same escape. */
export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  return {
    rng,
    seed,
    time: 0,
    distancePx: 0,
    speed: RUN.baseSpeed,
    lives: RUN.startLives,
    score: 0,
    corn: 0,
    golden: 0,
    feathers: 0,
    farmerGapM: RUN.farmerStartGapM,
    sinceHit: 99,
    invincible: 0,
    zone: 0,
    over: false,
    won: false,
    player: {
      y: VIEW.groundY - TURKEY.standHeight,
      vy: 0,
      grounded: true,
      sliding: false,
      runPhase: 0,
    },
    obstacles: [],
    pickups: [],
    particles: [],
    nextSpawnPx: 700,
  };
}

export function distanceM(world) {
  return world.distancePx / RUN.pxPerM;
}

export function zoneOf(world) {
  const m = distanceM(world);
  let zone = 0;
  for (let i = 0; i < ZONES.length; i += 1) {
    if (m >= ZONES[i].fromM) zone = i;
  }
  return zone;
}

/** How far into the next zone's sky the run is (0..1), for the dusk-to-night blend. */
export function zoneBlend(world) {
  const m = distanceM(world);
  const next = ZONES[world.zone + 1];
  if (!next) return 0;
  return Math.min(1, Math.max(0, (m - (next.fromM - 30)) / 30));
}

function playerBox(world) {
  const p = world.player;
  const height = p.sliding ? TURKEY.slideHeight : TURKEY.standHeight;
  return { x: TURKEY.x, y: p.y + (TURKEY.standHeight - height), width: TURKEY.width, height };
}

function obstacleBox(ob) {
  if (ob.type === 'branch') {
    // A low branch hangs in the air: its solid bar ends above a sliding turkey's head.
    return { x: ob.x, y: VIEW.groundY - 112, width: ob.width, height: 74 };
  }
  return { x: ob.x, y: VIEW.groundY - ob.height, width: ob.width, height: ob.height };
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function spawnObstacle(world, x) {
  const table = ZONE_TABLE[world.zone];
  const kind = pick(world.rng, table);
  const def = OBSTACLES[kind];
  const ob = { kind: KIND_OBSTACLE, type: kind, x, width: def.width, height: def.height, hit: false };
  world.obstacles.push(ob);
  // Corn rewards the move that clears the obstacle: an arc over a jump, a low row under a branch.
  if (def.clear === 'jump') {
    const arcY = VIEW.groundY - def.height - 92;
    for (let i = -1; i <= 1; i += 1) {
      world.pickups.push({
        kind: world.rng() < 0.08 ? KIND_GOLDEN : KIND_CORN,
        x: x + def.width / 2 + i * 44,
        y: arcY + Math.abs(i) * 26,
        taken: false,
      });
    }
  } else {
    for (let i = 0; i < 3; i += 1) {
      world.pickups.push({ kind: KIND_CORN, x: x + 6 + i * 26, y: VIEW.groundY - 26, taken: false });
    }
  }
  // A lone corn trail on the ground between dangers.
  if (world.rng() < 0.45) {
    const base = x + def.width + range(world.rng, 130, 220);
    for (let i = 0; i < 3; i += 1) {
      world.pickups.push({ kind: KIND_CORN, x: base + i * 34, y: VIEW.groundY - 26, taken: false });
    }
  }
  // A rare feather: a second chance, never twice in a row.
  if (world.rng() < 0.1 && world.feathersGiven !== true) {
    world.pickups.push({ kind: KIND_FEATHER, x: x + def.width + 320, y: VIEW.groundY - 130, taken: false });
  }
  return ob;
}

function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x,
      y,
      vx: range(world.rng, -140, 60),
      vy: range(world.rng, -260, -40),
      life: range(world.rng, 0.4, 0.9),
      maxLife: 0.9,
      size: range(world.rng, 3, 7),
      color,
    });
  }
}

/**
 * Advance the run by `dt` seconds. `input` is { jump: boolean, slide: boolean } — jump is
 * edge-triggered by the caller (main.js), slide is held. Returns an event bitmask.
 */
export function stepWorld(world, dt, input) {
  if (world.over) return EVENT_NONE;
  let events = EVENT_NONE;
  world.time += dt;
  const m = distanceM(world);
  world.speed = Math.min(RUN.maxSpeed, RUN.baseSpeed + m * RUN.speedPerM);

  const p = world.player;
  if (input.jump && p.grounded) {
    p.vy = TURKEY.jumpVelocity;
    p.grounded = false;
    p.sliding = false;
  }
  p.sliding = Boolean(input.slide && p.grounded);
  p.vy = Math.min(TURKEY.maxFall, p.vy + TURKEY.gravity * dt);
  p.y += p.vy * dt;
  const floorY = VIEW.groundY - TURKEY.standHeight;
  if (p.y >= floorY) {
    p.y = floorY;
    p.vy = 0;
    p.grounded = true;
  } else {
    p.grounded = false;
  }
  p.runPhase += (world.speed / 60) * dt;

  world.distancePx += world.speed * dt;
  world.score = Math.floor(distanceM(world)) * 2 + world.corn * 10 + world.golden * 50 + world.feathers * 25;
  world.sinceHit += dt;
  if (world.invincible > 0) world.invincible -= dt;
  // The farmer drops back a little while the turkey runs clean — never past the start gap.
  if (world.sinceHit > 2) {
    world.farmerGapM = Math.min(RUN.farmerStartGapM, world.farmerGapM + RUN.farmerRecoverMps * dt);
  }

  const newZone = zoneOf(world);
  if (newZone !== world.zone) {
    world.zone = newZone;
    events |= EVENT_ZONE;
  }

  // Spawn dangers ahead of the screen.
  world.nextSpawnPx -= world.speed * dt;
  if (world.nextSpawnPx <= 0) {
    spawnObstacle(world, VIEW.width + 120);
    // Room to land one jump and react before the next danger: never tighter than a
    // jump-flight plus a human's reaction time, even at top speed.
    const gap = Math.max(560, 980 - distanceM(world) * 0.4);
    world.nextSpawnPx = range(world.rng, gap * 0.8, gap * 1.25);
  }

  const dx = world.speed * dt;
  for (const ob of world.obstacles) ob.x -= dx;
  for (const pk of world.pickups) pk.x -= dx;
  world.obstacles = world.obstacles.filter((ob) => ob.x + ob.width > -80);
  world.pickups = world.pickups.filter((pk) => pk.x > -40 && !pk.taken);

  // Collisions with the turkey.
  const box = playerBox(world);
  for (const ob of world.obstacles) {
    if (ob.hit || world.invincible > 0) continue;
    if (overlaps(box, obstacleBox(ob))) {
      ob.hit = true;
      world.lives -= 1;
      world.invincible = RUN.invincibleSeconds;
      world.sinceHit = 0;
      world.farmerGapM -= RUN.farmerGainOnHitM;
      burst(world, TURKEY.x + 30, box.y + 20, '#ffffff', 14);
      burst(world, TURKEY.x + 30, box.y + 20, '#8a5a2b', 8);
      events |= EVENT_HIT;
      if (world.lives <= 0 || world.farmerGapM <= RUN.farmerCatchGapM) {
        world.over = true;
        world.won = false;
        return events | EVENT_CAUGHT;
      }
    }
  }
  for (const pk of world.pickups) {
    if (pk.taken) continue;
    const r = PICKUPS[pk.kind === KIND_CORN ? 'corn' : pk.kind === KIND_GOLDEN ? 'goldenCorn' : 'feather'].radius;
    const cx = pk.x;
    const cy = pk.y;
    if (cx > box.x - r && cx < box.x + box.width + r && cy > box.y - r && cy < box.y + box.height + r) {
      pk.taken = true;
      if (pk.kind === KIND_CORN) world.corn += 1;
      else if (pk.kind === KIND_GOLDEN) world.golden += 1;
      else {
        world.feathers += 1;
        if (world.lives < RUN.maxLives) world.lives += 1;
      }
      burst(world, cx, cy, pk.kind === KIND_FEATHER ? '#ffd94a' : '#ffcf3d', 6);
      events |= EVENT_PICKUP;
    }
  }

  // Particles drift and fade.
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 500 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);

  if (distanceM(world) >= RUN.winDistanceM) {
    world.over = true;
    world.won = true;
    burst(world, TURKEY.x + 30, box.y, '#ffd94a', 26);
    return events | EVENT_WIN;
  }
  return events;
}

export { STEP };
