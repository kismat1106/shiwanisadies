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
