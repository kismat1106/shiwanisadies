import { initChapters } from './chapters.js';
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

async function sculpture(canvas) {
  let mesh;
  try { const {loadFabric} = await import("./fabric-mesh.js"); mesh = await loadFabric(canvas); } catch { return; }
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  canvas.parentElement.classList.add('has-mesh');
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
  if(matchMedia('(pointer:coarse)').matches) addEventListener('scroll',()=>{ty=Math.min(1, scrollY/innerHeight*2);schedule();},{passive:true});
  canvas.addEventListener('webglcontextlost',()=>{visible=false;canvas.parentElement.classList.remove('has-mesh');});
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

const sequence = document.querySelector('[data-chapters]');
if (sequence) initChapters(sequence);
const canvas = document.querySelector('.collection-sculpture');
if (canvas) sculpture(canvas);
const category = document.body.dataset.pageCategory;
if (category && !canvas) import('./garment-relief.js').then(({initRelief}) => initRelief(document.querySelector('[data-detail]'), category));

const studies = document.querySelector('[data-studies]');
if (studies) {
  const photos = [...sequence.querySelectorAll('.chapter')].map(chapter => {
    const img = chapter.querySelector('img');
    const title = chapter.getAttribute('aria-label') + ' · exhibition artwork';
    return {src:img.src, thumbnail:img.src, title, alt:img.alt, width:1000, height:1250};
  });
  populateArchive(studies, photos);
}
const archive = document.querySelector('[data-archive]');
if (archive) approvedPhotos().then(photos => {
  const selection = category ? photos.filter(photo => photo.category === category) : photos;
  if (!selection.length) return;
  if (sequence) {
    sequence.querySelectorAll('.chapter').forEach(chapter => {
      const photo = selection.find(item => item.category === chapter.dataset.category);
      if (!photo) return;
      const image = chapter.querySelector('img');
      image.src = photo.src;
      image.alt = photo.alt;
      chapter.querySelector('[data-credit]').textContent = photo.title + ' · Boutique archive';
    });
  } else if (category) {
    const plate = document.querySelector('.room-plate');
    plate.classList.add('approved-plate');
    plate.querySelector('img').src = selection[0].src;
    plate.querySelector('img').alt = selection[0].alt;
    plate.querySelector('figcaption').textContent = selection[0].title + ' · Boutique archive';
  }
  populateArchive(archive, selection);
  if (!category) {
    const gallery = document.createElement('a');
    gallery.textContent = 'Archive';
    gallery.href = '#gallery';
    document.querySelector('.showroom-nav div').append(gallery);
  }
}).catch(error => console.warn('Could not load showroom photographs.', error));
