// Emberwood world: generation, rules, and one fixed step.
// The world is plain data; stepWorld advances it by dt seconds using `input`:
//   { mx, my, aimX, aimY, swing, gather, eat, build } — all fresh each step.
import {
  FIELD_W, FIELD_H, DAY_LENGTH, PLAYER_SPEED, PLAYER_RADIUS,
  AXE_RANGE, AXE_ARC, AXE_COOLDOWN, GATHER_RANGE,
  TREE_HITS, ROCK_HITS, WOOD_PER_TREE, STONE_PER_ROCK,
  BERRIES_PER_BUSH, BUSH_REGROW, TORCH_WOOD, TORCH_STONE,
  TORCH_LIGHT, WOLF_FEAR_RADIUS, HUNGER_DRAIN, STARVE_DPS,
  CAMPFIRE_HEAL, WOLF_BITE, WOLF_BITE_COOLDOWN, WOLF_HITS,
  WOLF_SPEED, EAT_HUNGER, EAT_HEALTH, NIGHTS_TO_WIN,
} from './config.js';
import { mulberry32, range } from './random.js';

export function makeWorld() {
  return {
    seed: 7,
    time: 0, // seconds since the game started
    day: 1,
    player: { x: FIELD_W / 2, y: FIELD_H / 2, hp: 100, hunger: 100, facing: 0, swingT: 0, swingCd: 0, hurtT: 0 },
    inv: { wood: 0, stone: 0, berry: 0 },
    trees: [],
    rocks: [],
    bushes: [],
    flowers: [],
    pond: { x: 0, y: 0, rx: 0, ry: 0 },
    campfire: { x: FIELD_W / 2, y: FIELD_H / 2 + 90 },
    torches: [],
    wolves: [],
    score: 0,
    kills: 0,
    gathered: 0,
    built: 0,
    over: false,
    won: false,
    message: '',
    messageT: 0,
    wolfSpawnT: 0,
  };
}

export function dayTime(world) {
  return world.time % DAY_LENGTH;
}

/** 0 = full day, 1 = deepest night. */
export function darkness(world) {
  const t = dayTime(world);
  if (t < 88) return 0;
  if (t < 100) return (t - 88) / 12;
  if (t < 138) return 1;
  if (t < DAY_LENGTH) return 1 - (t - 138) / 12;
  return 0;
}

export function isNight(world) {
  return darkness(world) > 0.45;
}

function say(world, text) {
  world.message = text;
  world.messageT = 4;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function resetWorld(world, seed = 7) {
  const fresh = makeWorld();
  Object.assign(world, fresh);
  world.seed = seed;
  const rng = mulberry32(seed);
  const cx = FIELD_W / 2;
  const cy = FIELD_H / 2;
  const clearOf = (x, y, r) => Math.hypot(x - cx, y - cy) > r && Math.hypot(x - world.campfire.x, y - world.campfire.y) > r;

  world.pond = { x: cx - 620, y: cy - 420, rx: 260, ry: 150 };
  const inPond = (x, y) => {
    const dx = (x - world.pond.x) / world.pond.rx;
    const dy = (y - world.pond.y) / world.pond.ry;
    return dx * dx + dy * dy < 1.15;
  };

  for (let i = 0; i < 74; i++) {
    const x = range(rng, 60, FIELD_W - 60);
    const y = range(rng, 60, FIELD_H - 60);
    if (!clearOf(x, y, 190) || inPond(x, y)) continue;
    world.trees.push({ x, y, r: 20 + rng() * 8, hits: TREE_HITS, sway: rng() * Math.PI * 2 });
  }
  for (let i = 0; i < 34; i++) {
    const x = range(rng, 60, FIELD_W - 60);
    const y = range(rng, 60, FIELD_H - 60);
    if (!clearOf(x, y, 170) || inPond(x, y)) continue;
    world.rocks.push({ x, y, r: 16 + rng() * 10, hits: ROCK_HITS });
  }
  for (let i = 0; i < 26; i++) {
    const x = range(rng, 60, FIELD_W - 60);
    const y = range(rng, 60, FIELD_H - 60);
    if (!clearOf(x, y, 160) || inPond(x, y)) continue;
    world.bushes.push({ x, y, r: 18, berries: BERRIES_PER_BUSH, regrow: 0 });
  }
  for (let i = 0; i < 90; i++) {
    const x = range(rng, 40, FIELD_W - 40);
    const y = range(rng, 40, FIELD_H - 40);
    if (inPond(x, y)) continue;
    world.flowers.push({ x, y, color: ['#e8e36a', '#d97bb5', '#ffffff'][Math.floor(rng() * 3)] });
  }
}

function litAt(world, x, y) {
  if (Math.hypot(x - world.campfire.x, y - world.campfire.y) < 190) return true;
  for (const t of world.torches) {
    if (Math.hypot(x - t.x, y - t.y) < TORCH_LIGHT) return true;
  }
  return false;
}

function nearestNode(world, list, x, y) {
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

export function stepWorld(world, dt, input) {
  if (world.over || world.won) return;
  const p = world.player;
  world.time += dt;
  const day = Math.floor(world.time / DAY_LENGTH) + 1;
  if (day !== world.day) {
    world.day = day;
    if (day > NIGHTS_TO_WIN) {
      world.won = true;
      world.score += 500;
      return;
    }
    say(world, day === 2 ? 'Day 2 — you survived the first night.' : `Day ${day} — keep going.`);
  }
  if (world.messageT > 0) world.messageT -= dt;
  if (p.hurtT > 0) p.hurtT -= dt;
  if (p.swingCd > 0) p.swingCd -= dt;

  // --- movement ------------------------------------------------------------
  let mx = input.mx || 0;
  let my = input.my || 0;
  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }
  p.x += mx * PLAYER_SPEED * dt;
  p.y += my * PLAYER_SPEED * dt;
  p.x = Math.max(24, Math.min(FIELD_W - 24, p.x));
  p.y = Math.max(24, Math.min(FIELD_H - 24, p.y));
  if (len > 0.1) p.facing = Math.atan2(my, mx);
  // Push out of solid nodes.
  for (const list of [world.trees, world.rocks]) {
    for (const n of list) {
      const d = Math.hypot(p.x - n.x, p.y - n.y);
      const min = n.r + PLAYER_RADIUS - 4;
      if (d > 0.01 && d < min) {
        p.x = n.x + ((p.x - n.x) / d) * min;
        p.y = n.y + ((p.y - n.y) / d) * min;
      }
    }
  }
  // The pond is not walkable.
  {
    const dx = (p.x - world.pond.x) / world.pond.rx;
    const dy = (p.y - world.pond.y) / world.pond.ry;
    const q = dx * dx + dy * dy;
    if (q < 1) {
      const s = 1 / Math.sqrt(q || 1);
      p.x = world.pond.x + dx * s * world.pond.rx;
      p.y = world.pond.y + dy * s * world.pond.ry;
    }
  }

  // --- hunger, health -------------------------------------------------------
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) {
    p.hp -= STARVE_DPS * dt;
  } else if (Math.hypot(p.x - world.campfire.x, p.y - world.campfire.y) < 150 && p.hp < 100) {
    p.hp = Math.min(100, p.hp + CAMPFIRE_HEAL * dt);
  }
  if (p.hp <= 0) {
    p.hp = 0;
    world.over = true;
    return;
  }

  // --- axe swing ------------------------------------------------------------
  if (input.swing && p.swingCd <= 0) {
    p.swingCd = AXE_COOLDOWN;
    p.swingT = 0.22;
    const aim = Math.atan2((input.aimY ?? p.y + 1) - p.y, (input.aimX ?? p.x + 1) - p.x);
    p.facing = aim;
    const inArc = (n) => {
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      if (d > AXE_RANGE + n.r) return false;
      let a = Math.atan2(n.y - p.y, n.x - p.x) - aim;
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      return Math.abs(a) < AXE_ARC;
    };
    let hit = false;
    for (const t of world.trees) {
      if (t.hits > 0 && inArc(t)) {
        t.hits -= 1;
        hit = true;
        if (t.hits <= 0) {
          world.inv.wood += WOOD_PER_TREE;
          world.gathered += WOOD_PER_TREE;
          world.score += 10;
          say(world, `Chopped a pine — +${WOOD_PER_TREE} wood.`);
        }
        break;
      }
    }
    if (!hit) {
      for (const r of world.rocks) {
        if (r.hits > 0 && inArc(r)) {
          r.hits -= 1;
          hit = true;
          if (r.hits <= 0) {
            world.inv.stone += STONE_PER_ROCK;
            world.gathered += STONE_PER_ROCK;
            world.score += 10;
            say(world, `Mined a boulder — +${STONE_PER_ROCK} stone.`);
          }
          break;
        }
      }
    }
    if (!hit) {
      for (const w of world.wolves) {
        if (inArc(w)) {
          w.hits -= 1;
          w.fleeT = 0.6;
          hit = true;
          if (w.hits <= 0) {
            w.dead = true;
            world.kills += 1;
            world.score += 40;
            say(world, 'Wolf driven off!');
          }
          break;
        }
      }
    }
  }
  if (p.swingT > 0) p.swingT -= dt;

  // --- gather / eat / build ---------------------------------------------------
  if (input.gather) {
    const b = nearestNode(world, world.bushes, p.x, p.y);
    if (b && b.d < GATHER_RANGE + b.node.r && b.node.berries > 0) {
      world.inv.berry += b.node.berries;
      world.gathered += b.node.berries;
      world.score += 5;
      say(world, `Picked ${b.node.berries} emberberries.`);
      b.node.berries = 0;
      b.node.regrow = BUSH_REGROW;
    }
  }
  if (input.eat && world.inv.berry > 0) {
    world.inv.berry -= 1;
    p.hunger = Math.min(100, p.hunger + EAT_HUNGER);
    p.hp = Math.min(100, p.hp + EAT_HEALTH);
    say(world, 'Ate an emberberry. Tasty and warm.');
  }
  if (input.build) {
    if (world.inv.wood >= TORCH_WOOD && world.inv.stone >= TORCH_STONE) {
      world.inv.wood -= TORCH_WOOD;
      world.inv.stone -= TORCH_STONE;
      world.torches.push({ x: p.x, y: p.y - 10, lit: true });
      world.built += 1;
      world.score += 30;
      say(world, 'Built a torch — its light keeps wolves away.');
    } else {
      say(world, `A torch needs ${TORCH_WOOD} wood and ${TORCH_STONE} stone.`);
    }
  }
  for (const b of world.bushes) {
    if (b.berries === 0) {
      b.regrow -= dt;
      if (b.regrow <= 0) b.berries = BERRIES_PER_BUSH;
    }
  }

  // --- wolves -----------------------------------------------------------------
  if (isNight(world)) {
    world.wolfSpawnT -= dt;
    const want = Math.min(1 + world.day, 4);
    if (world.wolfSpawnT <= 0 && world.wolves.filter((w) => !w.dead).length < want) {
      world.wolfSpawnT = 6;
      const rng = mulberry32(world.seed * 1000 + Math.floor(world.time) * 7 + world.wolves.length);
      const a = rng() * Math.PI * 2;
      const d = 620 + rng() * 200;
      const x = Math.max(40, Math.min(FIELD_W - 40, p.x + Math.cos(a) * d));
      const y = Math.max(40, Math.min(FIELD_H - 40, p.y + Math.sin(a) * d));
      world.wolves.push({ x, y, hits: WOLF_HITS, biteCd: 0, fleeT: 0, dead: false });
      say(world, 'Something howls in the dark…');
    }
  }
  for (const w of world.wolves) {
    if (w.dead) continue;
    if (w.biteCd > 0) w.biteCd -= dt;
    if (w.fleeT > 0) {
      w.fleeT -= dt;
      const a = Math.atan2(w.y - p.y, w.x - p.x);
      w.x += Math.cos(a) * WOLF_SPEED * 1.2 * dt;
      w.y += Math.sin(a) * WOLF_SPEED * 1.2 * dt;
      continue;
    }
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    const inLight = litAt(world, w.x, w.y) || litAt(world, p.x, p.y);
    if (d < WOLF_FEAR_RADIUS && inLight) {
      // Wolves circle the light instead of charging through it.
      const a = Math.atan2(w.y - p.y, w.x - p.x) + 0.9;
      w.x += Math.cos(a) * WOLF_SPEED * 0.7 * dt;
      w.y += Math.sin(a) * WOLF_SPEED * 0.7 * dt;
    } else if (d > 30) {
      w.x += ((p.x - w.x) / d) * WOLF_SPEED * dt;
      w.y += ((p.y - w.y) / d) * WOLF_SPEED * dt;
    }
    if (d < 30 && w.biteCd <= 0) {
      w.biteCd = WOLF_BITE_COOLDOWN;
      p.hp -= WOLF_BITE;
      p.hurtT = 0.5;
      const a = Math.atan2(p.y - w.y, p.x - w.x);
      p.x += Math.cos(a) * 26;
      p.y += Math.sin(a) * 26;
      say(world, 'A wolf bit you!');
      if (p.hp <= 0) {
        p.hp = 0;
        world.over = true;
        return;
      }
    }
  }
  world.wolves = world.wolves.filter((w) => !w.dead);
}
