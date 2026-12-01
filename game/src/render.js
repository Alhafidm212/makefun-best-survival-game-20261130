// Emberwood rendering: one canvas frame from the world state.
import { VIEW_W, VIEW_H, DAY_LENGTH, CAMPFIRE_LIGHT, TORCH_LIGHT } from './config.js';
import { dayTime, darkness, isNight } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 1.2 + t.sway) * 3;
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(t.x - 4, t.y - 6, 8, 22);
  const layers = t.hits > 0 ? 3 : 2;
  const greens = ['#2e6b34', '#357a3a', '#2a5c2f'];
  for (let i = 0; i < layers; i++) {
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(t.x + sway * (i + 1) * 0.3 - 26 + i * 4, t.y - 6 - i * 16);
    ctx.lineTo(t.x + sway * (i + 1) * 0.3, t.y - 44 - i * 16);
    ctx.lineTo(t.x + sway * (i + 1) * 0.3 + 26 - i * 4, t.y - 6 - i * 16);
    ctx.closePath();
    ctx.fill();
  }
  if (t.hits < 3) {
    ctx.fillStyle = '#d8c27a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕'.repeat(3 - t.hits), t.x, t.y - 52);
  }
}

function drawRock(ctx, r) {
  ctx.fillStyle = '#8b8f96';
  ctx.beginPath();
  ctx.moveTo(r.x - r.r, r.y + r.r * 0.5);
  ctx.lineTo(r.x - r.r * 0.5, r.y - r.r * 0.8);
  ctx.lineTo(r.x + r.r * 0.6, r.y - r.r * 0.6);
  ctx.lineTo(r.x + r.r, r.y + r.r * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9adb4';
  ctx.beginPath();
  ctx.moveTo(r.x - r.r * 0.5, r.y - r.r * 0.8);
  ctx.lineTo(r.x + r.r * 0.2, r.y - r.r * 0.9);
  ctx.lineTo(r.x + r.r * 0.6, r.y - r.r * 0.6);
  ctx.lineTo(r.x - r.r * 0.2, r.y - r.r * 0.3);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, b, time) {
  ctx.fillStyle = '#3f7a2e';
  ctx.beginPath();
  ctx.arc(b.x - 8, b.y, 12, 0, Math.PI * 2);
  ctx.arc(b.x + 8, b.y - 2, 12, 0, Math.PI * 2);
  ctx.arc(b.x, b.y - 9, 12, 0, Math.PI * 2);
  ctx.fill();
  if (b.berries > 0) {
    const tw = 0.6 + 0.4 * Math.sin(time * 3 + b.x);
    ctx.fillStyle = `rgba(230, 70, 60, ${tw})`;
    for (let i = 0; i < b.berries; i++) {
      ctx.beginPath();
      ctx.arc(b.x - 10 + i * 10, b.y - 4 - (i % 2) * 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFire(ctx, x, y, size, time) {
  const f = Math.sin(time * 9 + x) * 0.5 + 0.5;
  ctx.fillStyle = '#e07b2e';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.7, y);
  ctx.quadraticCurveTo(x - size * 0.4, y - size * (1.1 + f * 0.5), x, y - size * (1.3 + f * 0.4));
  ctx.quadraticCurveTo(x + size * 0.4, y - size * (1.1 + f * 0.5), x + size * 0.7, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5d76a';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.35, y);
  ctx.quadraticCurveTo(x - size * 0.2, y - size * (0.7 + f * 0.3), x, y - size * (0.9 + f * 0.3));
  ctx.quadraticCurveTo(x + size * 0.2, y - size * (0.7 + f * 0.3), x + size * 0.35, y);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx, p, time) {
  const bob = Math.sin(time * 6) * 1.5;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.3);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green tunic, head, hat.
  ctx.fillStyle = p.hurtT > 0 && Math.floor(time * 12) % 2 === 0 ? '#c0392b' : '#3f7a4a';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(0, -4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a1f';
  ctx.beginPath();
  ctx.arc(0, -7, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-11, -8, 22, 3);
  // Axe, swung when swinging.
  const swingA = p.swingT > 0 ? p.facing + Math.sin((0.22 - p.swingT) / 0.22 * Math.PI) * 1.6 - 0.8 : p.facing;
  ctx.save();
  ctx.rotate(swingA);
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(26, 0);
  ctx.stroke();
  ctx.fillStyle = '#c9ced6';
  ctx.beginPath();
  ctx.moveTo(26, -7);
  ctx.lineTo(34, 0);
  ctx.lineTo(26, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawWolf(ctx, w, time, px) {
  const run = Math.sin(time * 10 + w.x) * 2;
  ctx.save();
  ctx.translate(w.x, w.y + run * 0.3);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5b5f66';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  const dir = w.x < px ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(dir * 14, -6);
  ctx.lineTo(dir * 26, -12);
  ctx.lineTo(dir * 26, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e74c3c';
  ctx.beginPath();
  ctx.arc(dir * 20, -7, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

export function render(ctx, world, screen, cam) {
  const time = world.time;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#79a75a';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  // Grass tufts (deterministic from position hash).
  ctx.strokeStyle = 'rgba(60,110,50,0.5)';
  ctx.lineWidth = 2;
  for (let gx = 0; gx < 2600; gx += 90) {
    for (let gy = 0; gy < 1800; gy += 90) {
      const h = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1;
      if (h > 0.45) {
        ctx.beginPath();
        ctx.moveTo(gx + h * 40, gy + h * 30);
        ctx.lineTo(gx + h * 40 + 4, gy + h * 30 - 9);
        ctx.moveTo(gx + h * 40 + 8, gy + h * 30);
        ctx.lineTo(gx + h * 40 + 10, gy + h * 30 - 7);
        ctx.stroke();
      }
    }
  }
  // Pond.
  ctx.fillStyle = '#4d8fb5';
  ctx.beginPath();
  ctx.ellipse(world.pond.x, world.pond.y, world.pond.rx, world.pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(world.pond.x - 60, world.pond.y - 40, 90, 26, -0.3, 0, Math.PI * 2);
  ctx.fill();
  for (const f of world.flowers) {
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Campfire ring.
  ctx.fillStyle = '#6e6e6e';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(world.campfire.x + Math.cos(a) * 26, world.campfire.y + Math.sin(a) * 26, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFire(ctx, world.campfire.x, world.campfire.y, 16, time);
  for (const t of world.torches) {
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(t.x - 3, t.y - 4, 6, 22);
    drawFire(ctx, t.x, t.y - 4, 11, time);
  }
  const all = [
    ...world.trees.map((n) => ({ y: n.y, draw: () => drawTree(ctx, n, time) })),
    ...world.rocks.map((n) => ({ y: n.y, draw: () => drawRock(ctx, n) })),
    ...world.bushes.map((n) => ({ y: n.y, draw: () => drawBush(ctx, n, time) })),
    ...world.wolves.map((n) => ({ y: n.y, draw: () => drawWolf(ctx, n, time, world.player.x) })),
    { y: world.player.y, draw: () => drawPlayer(ctx, world.player, time) },
  ];
  all.sort((a, b) => a.y - b.y);
  for (const item of all) item.draw();
  ctx.restore();

  // --- night darkness with holes of light -------------------------------------
  const dark = darkness(world);
  if (dark > 0.02) {
    const off = document.createElement('canvas');
    off.width = VIEW_W;
    off.height = VIEW_H;
    const octx = off.getContext('2d');
    octx.fillStyle = `rgba(8, 12, 38, ${0.82 * dark})`;
    octx.fillRect(0, 0, VIEW_W, VIEW_H);
    octx.globalCompositeOperation = 'destination-out';
    const holes = [
      { x: world.campfire.x - cam.x, y: world.campfire.y - cam.y, r: CAMPFIRE_LIGHT },
      { x: world.player.x - cam.x, y: world.player.y - cam.y, r: 110 },
      ...world.torches.map((t) => ({ x: t.x - cam.x, y: t.y - cam.y, r: TORCH_LIGHT })),
    ];
    for (const h of holes) {
      const g = octx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.7)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = g;
      octx.beginPath();
      octx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      octx.fill();
    }
    ctx.drawImage(off, 0, 0);
  }

  // --- HUD ---------------------------------------------------------------------
  ctx.textBaseline = 'alphabetic';
  // Top-left: health + hunger.
  bar(ctx, 16, 16, 240, 20, world.player.hp / 100, '#c0392b', `❤ ${Math.ceil(world.player.hp)}`);
  bar(ctx, 16, 42, 240, 20, world.player.hunger / 100, '#d98a1f', `🍗 ${Math.ceil(world.player.hunger)}`);
  // Top-right: day + clock.
  const t = dayTime(world);
  const night = isNight(world);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(VIEW_W - 236, 16, 220, 46);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Day ${world.day} / ${3}`, VIEW_W - 30, 36);
  ctx.font = '16px sans-serif';
  ctx.fillText(night ? '🌙 Night — wolves hunt' : '☀️ Day — gather & build', VIEW_W - 30, 56);
  // Clock arc.
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(VIEW_W - 250, 39, 14, 0, Math.PI * 2);
  ctx.stroke();
  const ca = -Math.PI / 2 + (t / DAY_LENGTH) * Math.PI * 2;
  ctx.fillStyle = night ? '#f5d76a' : '#f39c12';
  ctx.beginPath();
  ctx.arc(VIEW_W - 250 + Math.cos(ca) * 14, 39 + Math.sin(ca) * 14, 4, 0, Math.PI * 2);
  ctx.fill();
  // Bottom-left: inventory.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(16, VIEW_H - 64, 330, 48);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🪵 Wood ${world.inv.wood}   🪨 Stone ${world.inv.stone}   🫐 Berries ${world.inv.berry}`, 28, VIEW_H - 34);
  // Bottom-right: score.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(VIEW_W - 190, VIEW_H - 64, 174, 48);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${world.score}  •  ☠ ${world.kills}`, VIEW_W - 30, VIEW_H - 34);
  // Message toast.
  if (world.messageT > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    const w = ctx.measureText(world.message).width + 28;
    ctx.fillRect((VIEW_W - w) / 2, 76, w, 32);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, VIEW_W / 2, 97);
  }
  // Controls hint.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(16, 70, 330, 26);
  ctx.fillStyle = '#ddd';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD move · Click chop / fight · E gather · F eat · B build torch', 26, 87);

  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(6, 10, 26, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#f5d76a';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMBERWOOD', VIEW_W / 2, 250);
    ctx.fillStyle = '#fff';
    ctx.font = '22px sans-serif';
    ctx.fillText('Survive three nights in the pine woods.', VIEW_W / 2, 300);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#cfe8c0';
    ctx.fillText('Gather wood and stone by day. Eat emberberries. Build torches.', VIEW_W / 2, 340);
    ctx.fillText('When the wolves come, keep to the firelight — or fight.', VIEW_W / 2, 366);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Click to begin', VIEW_W / 2, 440);
  }
  if (screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(20, 4, 4, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#e74c3c';
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('The woods keep you.', VIEW_W / 2, 300);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(`You survived ${world.day - 1} night${world.day - 1 === 1 ? '' : 's'} — score ${world.score}.`, VIEW_W / 2, 350);
    ctx.fillText('Refresh to try again.', VIEW_W / 2, 384);
  }
  if (screen === SCREEN_WIN) {
    ctx.fillStyle = 'rgba(6, 20, 8, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#f5d76a';
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Dawn of day four.', VIEW_W / 2, 300);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(`You survived all three nights — score ${world.score}.`, VIEW_W / 2, 350);
    ctx.fillText('The woods are yours now.', VIEW_W / 2, 384);
  }
}
