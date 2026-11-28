// Tom's Thanksgiving Escape — wiring: the loop, the screens, the sounds, the save.
// Owns the canvas sizing, the state machine (title → playing → paused / won / caught),
// keyboard and touch input, the best score, and the ?shot= scenes for screenshots.
import { VIEW, STEP } from './config.js';
import { createWorld, stepWorld, distanceM, EVENT_HIT, EVENT_PICKUP, EVENT_WIN, EVENT_CAUGHT, EVENT_ZONE } from './world.js';
import { drawFrame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_WON, SCREEN_CAUGHT } from './render.js';
import { createInput, touchControlsWanted } from './input.js';
import {
  unlockAudio, playJump, playSlide, playCorn, playFeather, playHit, playZone, playWin, playCaught,
  toggleMute, isMuted,
} from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const startButton = document.getElementById('btn-start');
const restartButton = document.getElementById('btn-restart');
const touchBar = document.getElementById('touch-bar');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7') || 7;

let world = createWorld(seed);
let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem('turkey-run-2-best') || '0') || 0;
} catch {
  best = 0;
}
let paused = false;
let lastStatus = '';

function saveBest() {
  if (world.score > best) {
    best = world.score;
    try {
      window.localStorage.setItem('turkey-run-2-best', String(best));
    } catch {
      // Private mode or a host that blocks storage: the run still counts.
    }
  }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  const w = Math.floor(VIEW.width * scale);
  const h = Math.floor(VIEW.height * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(VIEW.width * dpr);
  canvas.height = Math.floor(VIEW.height * dpr);
  // Draw in logical 960x540 coordinates regardless of the backing size.
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
}

function showButtons() {
  const onTitle = screen === SCREEN_TITLE;
  const onEnd = screen === SCREEN_WON || screen === SCREEN_CAUGHT;
  startButton.hidden = !onTitle;
  restartButton.hidden = !onEnd;
  touchBar.classList.toggle('visible', touchControlsWanted() && screen === SCREEN_PLAY);
  restartButton.textContent = '再跑一次';
}

function announce(text) {
  if (text === lastStatus) return;
  lastStatus = text;
  if (statusEl) statusEl.textContent = text;
}

function startRun() {
  unlockAudio();
  world = createWorld(seed + Math.floor(Math.random() * 100000));
  screen = SCREEN_PLAY;
  paused = false;
  showButtons();
  announce(`开始逃亡。分数 0，距离 0 米，${world.lives} 条命。`);
}

function endRun(won) {
  screen = won ? SCREEN_WON : SCREEN_CAUGHT;
  saveBest();
  showButtons();
  announce(won ? `逃出生天！分数 ${world.score}。` : `被农夫抓住了。分数 ${world.score}。`);
  if (won) playWin();
  else playCaught();
}

const input = createInput({
  onJump(source) {
    unlockAudio();
    if (screen === SCREEN_TITLE) {
      startRun();
      input.takeJump();
      return;
    }
    if (screen === SCREEN_WON || screen === SCREEN_CAUGHT) {
      startRun();
      input.takeJump();
      return;
    }
    if (screen === SCREEN_PLAY && !paused && world.player.grounded) playJump();
  },
  onSlide(held, source) {
    if (held && screen === SCREEN_PLAY && !paused && world.player.grounded) playSlide();
  },
  onConfirm() {
    unlockAudio();
    if (screen !== SCREEN_PLAY) startRun();
  },
  onPause() {
    if (screen === SCREEN_PLAY) {
      paused = !paused;
    }
  },
  onMute() {
    toggleMute();
  },
});

startButton?.addEventListener('click', () => startRun());
restartButton?.addEventListener('click', () => startRun());

window.addEventListener('resize', fitCanvas);
fitCanvas();

// A staged scene (?shot=title|play|win|caught) renders one frozen frame for a screenshot:
// the world is played forward by the real rules, then drawn once. No loop runs.
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  if (world.over) saveBest();
  fitCanvas();
  showButtons();
  drawFrame(ctx, world, screen, best);
  announce(shot === 'win' ? '逃出生天！' : shot === 'caught' ? '被农夫抓住了。' : '火鸡汤姆大逃亡');
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY && !paused) {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        const jumped = input.takeJump();
        const before = { corn: world.corn, golden: world.golden, feathers: world.feathers };
        const events = stepWorld(world, STEP, { jump: jumped, slide: input.slideHeld });
        if (events & EVENT_PICKUP) {
          // The sound follows what was just taken: gold, a feather, or plain corn.
          if (world.feathers > before.feathers) playFeather();
          else playCorn(world.golden > before.golden);
        }
        if (events & EVENT_HIT) playHit();
        if (events & EVENT_ZONE) playZone();
        if (events & EVENT_WIN) {
          endRun(true);
          break;
        }
        if (events & EVENT_CAUGHT) {
          endRun(false);
          break;
        }
      }
    } else {
      input.takeJump();
      acc = 0;
    }
    const shown = screen === SCREEN_PLAY && paused ? SCREEN_PAUSED : screen;
    drawFrame(ctx, world, shown, best);
    if (screen === SCREEN_PLAY && !paused) {
      announce(`分数 ${world.score}，距离 ${Math.floor(distanceM(world))} 米，${world.lives} 条命。`);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Test and tooling handle: the live state, for the play-through check. Read-only use.
window.__turkeyRun = {
  get world() {
    return world;
  },
  get screen() {
    return screen;
  },
  get best() {
    return best;
  },
  get paused() {
    return paused;
  },
  start: startRun,
  get muted() {
    return isMuted();
  },
};
