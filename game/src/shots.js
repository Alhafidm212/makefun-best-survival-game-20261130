// The screenshot scenes behind ?shot=start|day|night|build. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { FIELD_W, FIELD_H } from './config.js';
import { stepWorld, resetWorld, dayTime } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const SAMPLE_DT = 1 / 60;
const START_SECONDS = 3;
const DAY_SECONDS = 30;
const NIGHT_SECONDS = 12;
const BUILD_SECONDS = 8;

/** A fake input object shaped like the real one, driven by a direction. */
function inputFor(dx, dy, aim) {
  return {
    mx: Math.abs(dx) > 24 ? Math.sign(dx) : 0,
    my: Math.abs(dy) > 24 ? Math.sign(dy) : 0,
    aimX: aim ? aim.x : 0,
    aimY: aim ? aim.y : 0,
    swing: false,
    gather: false,
    eat: false,
    build: false,
  };
}

function nearest(list, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const n of list) {
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best ? { node: best, d: bestD } : null;
}

/** Steer toward the nearest tree or berry bush; swing when close; flee wolves. */
function autopilot(world) {
  const p = world.player;
  const wolf = nearest(world.wolves.filter((w) => !w.dead), p.x, p.y);
  let target = null;
  let dx = 0;
  let dy = 0;
  if (wolf && wolf.d < 130) {
    // Run for the campfire light.
    dx = world.campfire.x - p.x;
    dy = world.campfire.y - p.y;
    target = { x: world.campfire.x, y: world.campfire.y };
  } else {
    const tree = nearest(world.trees.filter((t) => t.hits > 0), p.x, p.y);
    const bush = nearest(world.bushes.filter((b) => b.berries > 0), p.x, p.y);
    const pick = bush && (!tree || bush.d < tree.d * 0.8) ? bush : tree;
    if (pick) {
      target = pick.node;
      dx = pick.node.x - p.x;
      dy = pick.node.y - p.y;
    } else {
      dx = FIELD_W / 2 - p.x;
      dy = FIELD_H / 2 - p.y;
      target = { x: FIELD_W / 2, y: FIELD_H / 2 };
    }
  }
  const d = Math.hypot(dx, dy);
  const input = inputFor(dx, dy, target);
  const inRange = target && Math.hypot(target.x - p.x, target.y - p.y) < 80;
  if (inRange) {
    const isBush = world.bushes.includes(target);
    if (isBush) input.gather = true;
    else input.swing = true;
  }
  if (wolf && wolf.d < 70) input.swing = true;
  return input;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Names: start, day, night, build; anything else is start.
 */
export function stageShot(name, world) {
  resetWorld(world, 7);
  if (name === 'night') {
    // Jump to the first night and let three wolves close in.
    world.time = 102;
    world.wolves.push(
      { x: world.player.x + 260, y: world.player.y - 120, hits: 2, biteCd: 0, fleeT: 0, dead: false },
      { x: world.player.x - 300, y: world.player.y + 90, hits: 2, biteCd: 0, fleeT: 0, dead: false },
      { x: world.player.x + 120, y: world.player.y + 300, hits: 2, biteCd: 0, fleeT: 0, dead: false },
    );
    for (let i = 0; i < NIGHT_SECONDS / SAMPLE_DT; i += 1) {
      stepWorld(world, SAMPLE_DT, autopilot(world));
      if (world.over || world.won) break;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'build') {
    // Gather first, then build a torch at dusk.
    for (let i = 0; i < DAY_SECONDS / SAMPLE_DT; i += 1) {
      stepWorld(world, SAMPLE_DT, autopilot(world));
      if (world.over || world.won) break;
    }
    world.inv.wood = Math.max(world.inv.wood, 5);
    world.inv.stone = Math.max(world.inv.stone, 4);
    const input = inputFor(0, 0, null);
    input.build = true;
    stepWorld(world, SAMPLE_DT, input);
    world.time = 88; // dusk: the torch light shows against the darkening woods
    for (let i = 0; i < BUILD_SECONDS / SAMPLE_DT; i += 1) {
      stepWorld(world, SAMPLE_DT, inputFor(0, 0, null));
      if (world.over || world.won) break;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'day') {
    for (let i = 0; i < DAY_SECONDS / SAMPLE_DT; i += 1) {
      stepWorld(world, SAMPLE_DT, autopilot(world));
      if (world.over || world.won) break;
    }
    return { screen: SCREEN_PLAY };
  }
  for (let i = 0; i < START_SECONDS / SAMPLE_DT; i += 1) {
    stepWorld(world, SAMPLE_DT, inputFor(0, 0, null));
  }
  return { screen: SCREEN_TITLE };
}

export function screenFor(world) {
  if (world.won) return SCREEN_WIN;
  if (world.over) return SCREEN_OVER;
  return SCREEN_PLAY;
}

export { dayTime };
