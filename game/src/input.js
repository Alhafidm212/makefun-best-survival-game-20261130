// Keyboard + mouse input for Emberwood. Each frame, readInput returns a fresh
// object shaped like the one stepWorld expects; edge presses (swing, gather,
// eat, build) are true for exactly one frame.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 640, y: 360, down: false, pressed: false };
  let swing = false;
  let gather = false;
  let eat = false;
  let build = false;

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.key.toLowerCase());
    if (e.key === 'e' || e.key === 'E') gather = true;
    if (e.key === 'f' || e.key === 'F') eat = true;
    if (e.key === 'b' || e.key === 'B') build = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      mouse.down = true;
      swing = true;
      mouse.pressed = true;
    }
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    mouse,
    read(cam) {
      const mx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      const my = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
      const out = {
        mx,
        my,
        aimX: mouse.x + cam.x,
        aimY: mouse.y + cam.y,
        swing,
        gather,
        eat,
        build,
      };
      swing = false;
      gather = false;
      eat = false;
      build = false;
      return out;
    },
  };
}
