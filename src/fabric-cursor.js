

const canvas = document.createElement('canvas');
canvas.className = 'fabric-cursor';
canvas.setAttribute('aria-hidden', 'true');
document.body.append(canvas);

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
let targetX = 0, targetY = 0, x = 0, y = 0, vx = 0, vy = 0;
let mesh, loading = false, unavailable = false, visible = false, frame = 0, lastTime = 0;
let opacity = 0, disposed = false;

function animate(now) {
  frame = 0;
  const dt = Math.min((now - lastTime) / 1000, .032);
  lastTime = now;
  const drag = Math.exp(-13 * dt);
  vx = (vx + (targetX - x) * 160 * dt) * drag;
  vy = (vy + (targetY - y) * 160 * dt) * drag;
  x += vx * dt;
  y += vy * dt;
  opacity += ((visible ? 1 : 0) - opacity) * (1 - Math.exp(-12 * dt));
  canvas.style.opacity = opacity;
  canvas.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  mesh.render(.12 * Math.sin(x / 170) + .3 * Math.sin(y / 190), clamp((targetX - x) / 65, -1, 1), clamp(vy / 280, -1, 1));
  if ((visible && (Math.abs(targetX-x) + Math.abs(targetY-y) + Math.abs(vx) + Math.abs(vy) > .1 || opacity < .995)) || (!visible && opacity > .015)) frame = requestAnimationFrame(animate);
  else if (!visible) canvas.style.opacity = 0;
}

function hide(immediate = false) {
  visible = false;
  if (!immediate && mesh && !frame && opacity > .015) { lastTime = performance.now(); frame = requestAnimationFrame(animate); }
  if (immediate) {
    cancelAnimationFrame(frame);
    frame = opacity = 0;
    canvas.style.opacity = 0;
  }
}

async function show(px, py) {
  if (!motion.matches || unavailable || document.hidden || disposed) return;
  targetX = px;
  targetY = py;
  const entering = !visible;
  visible = true;
  if (loading) return;
  if (!mesh) {
    loading = true;
    try { const {loadFabric} = await import('./fabric-mesh.js'); mesh = await loadFabric(canvas); }
    catch { unavailable = true; }
    finally { loading = false; }
  }
  if (disposed) { mesh?.dispose(); mesh = null; return; }
  if (!mesh || !visible || frame) return;
  if (entering) { x = targetX; y = targetY; vx = vy = 0; }
  lastTime = performance.now();
  frame = requestAnimationFrame(animate);
}

const protectedElements = 'a, button, input, textarea, select, nav, footer, dialog';
document.addEventListener('pointermove', event => {
  if (!fine.matches || event.pointerType === 'touch') return;
  if (!event.target.closest('[data-fabric]') || event.target.closest(protectedElements)) return hide();
  show(event.clientX, event.clientY);
}, { passive: true });

function onScroll() {
  if (fine.matches) return hide(true);
  const stage = document.querySelector('.hero__stage');
  const bounds = stage.getBoundingClientRect();
  if (scrollY < 10 || bounds.top < -10 || bounds.bottom < innerHeight * .8) return hide(true);
  show(innerWidth * .73, innerHeight * .74);
}

window.addEventListener('scroll', onScroll, { passive: true });
document.addEventListener('pointerout', event => { if (!event.relatedTarget) hide(); });
window.addEventListener('blur', () => hide(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) hide(true); });
motion.addEventListener('change', () => hide(true));
fine.addEventListener('change', () => hide(true));
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  hide(true);
  mesh = null;
  unavailable = true;
});
canvas.addEventListener('webglcontextrestored', () => { unavailable = false; });
window.addEventListener('pagehide', event => {
  hide(true);
  if (!event.persisted) {
    disposed = true;
    mesh?.dispose();
    mesh = null;
  }
});
