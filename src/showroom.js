import { loadFabric } from './fabric-mesh.js';
import { populateArchive } from './spatial-archive.js';

const catalogue = new URL('../assets/catalogue/', import.meta.url);

async function approvedPhotos() {
  const response = await fetch(new URL('manifest.json', catalogue));
  if (!response.ok) return [];
  return (await response.json()).filter(item =>
    item.approvalStatus === 'approved' && item.alt && item.title &&
    item.optimizedPath && item.thumbnailPath && item.width > 0 && item.height > 0
  ).map(item => ({
    ...item,
    src: new URL(item.optimizedPath, catalogue).href,
    thumbnail: new URL(item.thumbnailPath, catalogue).href
  }));
}

function services(photos) {
  const scene = document.querySelector('.service-scene');
  if (!scene || !photos.length) return;
  const titles = Array.from(document.querySelectorAll('[data-category]'));
  const images = titles.map(row => photos.find(photo => photo.category === row.dataset.category));
  titles.forEach((row, i) => row.classList.toggle('has-photo', Boolean(images[i])));
  const img = scene.querySelector('img');
  let active = null;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  function update() {
    const mid = innerHeight * .52;
    const index = titles.findIndex(row => row.getBoundingClientRect().bottom > mid);
    const photo = images[index];
    scene.hidden = !photo;
    if (photo && active !== photo) {
      img.parentElement.href = titles[index].querySelector('a').href;
      img.src = photo.src;
      img.alt = photo.alt;
    }
    if (photo && motion.matches) {
      const bounds = titles[index].getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (mid - bounds.top) / bounds.height));
      img.style.transform = `translateY(${(progress - .5) * -24}px) rotate(${(progress - .5) * 3}deg)`;
    } else img.style.transform = '';
    active = photo;
  }
  let pending = false;
  function schedule() {
    if (!pending) requestAnimationFrame(() => { pending = false; update(); });
    pending = true;
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  motion.addEventListener('change', schedule);
  update();
}

async function sculpture(canvas) {
  let mesh;
  try { mesh = await loadFabric(canvas); } catch { return; }
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  canvas.parentElement.querySelector('.study-credit').hidden = false;
  let visible = false, frame = 0, x = 0, y = 0, tx = 0, ty = 0;
  function draw(now) {
    frame = 0;
    if (!visible || document.hidden) return;
    x += (tx - x) * .07;
    y += (ty - y) * .07;
    mesh.render(motion.matches ? now * .00035 : 0, motion.matches ? x : 0, motion.matches ? y : 0);
    if (motion.matches) frame = requestAnimationFrame(draw);
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(draw); }
  const opening = canvas.closest('header');
  opening.addEventListener('pointermove', event => {
    const rect = opening.getBoundingClientRect();
    tx = (event.clientX / rect.width - .5) * 2;
    ty = ((event.clientY - rect.top) / rect.height - .5) * 2;
  });
  opening.addEventListener('pointerleave', () => { tx = ty = 0; });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(canvas);
  new ResizeObserver(schedule).observe(canvas);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', schedule);
  window.addEventListener('pagehide', event => {
    if (!event.persisted) { cancelAnimationFrame(frame); mesh.dispose(); }
  });
}

const canvas = document.querySelector('.collection-sculpture');
if (canvas) sculpture(canvas);
const category = document.body.dataset.pageCategory;
approvedPhotos().then(photos => {
  const selection = category ? photos.filter(photo => photo.category === category) : photos;
  services(photos);
  if (selection.length) {
    populateArchive(document.querySelector('[data-archive]'), selection);
    if (category && !canvas) {
      const photo = new Image();
      photo.className = 'collection-photo';
      photo.src = selection[0].src;
      photo.alt = selection[0].alt;
      document.querySelector('.collection-opening').prepend(photo);
    }
    if (!category) {
      const gallery = document.createElement('a');
      gallery.textContent = 'Gallery';
      gallery.href = '#gallery';
      document.querySelector('.showroom-nav').firstElementChild.after(gallery);
    }
  }
}).catch(error => console.warn('Could not load showroom photographs.', error));
