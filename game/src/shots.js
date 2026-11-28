// The screenshot scenes behind ?shot=title|play|win|caught.
// Each scene plays the real rules forward from a fresh world, steered by a simple autopilot
// that reads the next obstacle and jumps or slides in time — so every frame is what a real
// run looks like, and the same seed always gives the same frame. The win scene plays a
// whole escape to the forest edge: the victory screen it shows was really earned.
import { STEP } from './config.js';
import { stepWorld, distanceM, EVENT_WIN, EVENT_CAUGHT } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_WON, SCREEN_CAUGHT } from './render.js';

const SAMPLE = STEP;

/** The next danger that still overlaps the turkey or is ahead of its tail. */
function nextDanger(world) {
  const tail = 150;
  let best = null;
  for (const ob of world.obstacles) {
    if (ob.x + ob.width < tail) continue;
    if (!best || ob.x < best.x) best = ob;
  }
  return best;
}

/**
 * Decide jump / slide from the next obstacle alone. Jumpable dangers (fence, hay bale, oven,
 * knife) want a jump started while they are about one third of a jump-flight away, so the
 * obstacle passes under the turkey near the top of its arc; a low branch wants the turkey
 * sliding from before it arrives until its bar has cleared the turkey's tail. Nothing
 * ahead: run.
 */
function autopilot(world) {
  const ob = nextDanger(world);
  const input = { jump: false, slide: false };
  if (!ob) return input;
  const gap = ob.x - (150 + 58);
  if (ob.type === 'branch') {
    if (gap < 150) input.slide = true;
    return input;
  }
  if (gap < world.speed * 0.42 && gap > -30 && world.player.grounded) input.jump = true;
  return input;
}

/** Step the world with the autopilot until `done(world)` or `limitSeconds` run out. */
function playUntil(world, limitSeconds, done) {
  const steps = Math.floor(limitSeconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(world, SAMPLE, autopilot(world));
    if (done(world, events)) return events;
    if (world.over) return events;
  }
  return 0;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * title: a few seconds of farmyard running behind the title card.
 * play: a mid-run moment in the cornfield at dusk, farmer in sight.
 * win: a full escape, played to the forest edge — the victory screen is real.
 * caught: a careless run (the pilot reacts late) until the farmer grabs Tom.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    playUntil(world, 42, (w) => distanceM(w) >= 235);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'win') {
    playUntil(world, 400, (w, events) => (events & EVENT_WIN) !== 0);
    return { screen: world.won ? SCREEN_WON : SCREEN_PLAY };
  }
  if (name === 'caught') {
    // A hurried pilot: it only looks a short way ahead, so it is caught out once the run
    // speeds up — the same mistakes a rushed player makes.
    const lazy = (w) => {
      const ob = nextDanger(w);
      if (!ob) return { jump: false, slide: false };
      const gap = ob.x - 208;
      if (ob.type === 'branch') return { jump: false, slide: gap < 40 };
      return { jump: gap < 60 && w.player.grounded, slide: false };
    };
    const steps = Math.floor(400 / SAMPLE);
    for (let i = 0; i < steps; i += 1) {
      const events = stepWorld(world, SAMPLE, lazy(world));
      if ((events & EVENT_CAUGHT) !== 0 || world.over) break;
    }
    return { screen: world.won ? SCREEN_WON : SCREEN_CAUGHT };
  }
  playUntil(world, 5, () => false);
  return { screen: SCREEN_TITLE };
}

/** The screenshot autopilot, exported for the offline tuning check (tools/sim.mjs). */
export { autopilot };
