const hero = document.querySelector('.hero');
const stage = hero.querySelector('.hero__stage');
let framePending = false;

function updateHero() {
  framePending = false;
  const bounds = hero.getBoundingClientRect();
  const pinnedDistance = bounds.height - stage.getBoundingClientRect().height;
  const progress = pinnedDistance > 0
    ? Math.min(1, Math.max(0, -bounds.top / pinnedDistance))
    : 0;

  hero.style.setProperty('--progress', progress);
}

function scheduleUpdate() {
  if (!framePending) {
    framePending = true;
    requestAnimationFrame(updateHero);
  }
}

hero.classList.add('hero--animated');
updateHero();
window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', scheduleUpdate);
window.addEventListener('pageshow', scheduleUpdate);
new ResizeObserver(scheduleUpdate).observe(hero);

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
stage.addEventListener('pointermove', event => {
  if (!motion.matches) return;
  const rect = stage.getBoundingClientRect();
  hero.style.setProperty('--px', 2 * event.clientX / rect.width - 1);
  hero.style.setProperty('--py', 2 * (event.clientY - rect.top) / rect.height - 1);
}, {passive:true});
stage.addEventListener('pointerleave', () => {
  hero.style.setProperty('--px', 0);
  hero.style.setProperty('--py', 0);
});
