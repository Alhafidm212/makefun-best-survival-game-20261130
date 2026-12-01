// Emberwood — entry point. Runs the live game, or stages one deterministic
// screenshot scene when the URL carries ?shot=<name>&seed=<n>.
import { VIEW_W, VIEW_H, FIELD_W, FIELD_H } from './config.js';
import { makeWorld, resetWorld, stepWorld } from './world.js';
import { render, SCREEN_TITLE, SCREEN_PLAY } from './render.js';
import { createInput } from './input.js';
import { stageShot, screenFor } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7) || 7;

const world = makeWorld();
resetWorld(world, seed);

const cam = { x: 0, y: 0 };
function updateCam() {
  cam.x = Math.max(0, Math.min(FIELD_W - VIEW_W, world.player.x - VIEW_W / 2));
  cam.y = Math.max(0, Math.min(FIELD_H - VIEW_H, world.player.y - VIEW_H / 2));
}

if (shot) {
  // Screenshot mode: stage the scene synchronously, draw one frame, stop.
  const staged = stageShot(shot, world);
  updateCam();
  render(ctx, world, staged.screen, cam);
  document.title = `Emberwood — ${shot}`;
} else {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let started = false;
  canvas.addEventListener('mousedown', () => {
    if (!started) {
      started = true;
      screen = SCREEN_PLAY;
    }
  });
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (started && !world.over && !world.won) {
      stepWorld(world, dt, input.read(cam));
      screen = screenFor(world);
    }
    updateCam();
    render(ctx, world, screen, cam);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
