export function populateArchive(section, photos) {
  const stage = section.querySelector('.archive-images');
  const corridor = section.querySelector('.archive-corridor');
  const dialog = document.createElement('dialog');
  dialog.className = 'archive-dialog';
  dialog.setAttribute('aria-label', 'Photograph');
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.addEventListener('click', () => dialog.close());
  const full = new Image();
  const caption = document.createElement('p');
  dialog.append(close, full, caption);
  section.append(dialog);

  const buttons = photos.map(photo => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'View ' + photo.title);
    const img = new Image(photo.width, photo.height);
    img.loading = 'lazy';
    img.alt = photo.alt;
    img.src = photo.thumbnail;
    button.append(img);
    button.addEventListener('click', () => {
      full.src = photo.src;
      full.alt = photo.alt;
      caption.textContent = photo.title;
      dialog.showModal();
    });
    const label = document.createElement("small");
    label.textContent = photo.title;
    button.append(label);
    stage.append(button);
    return button;
  });
  section.hidden = false;
  if (photos.length === 1 || !CSS.supports('perspective', '850px')) return;
  const media = matchMedia('(min-width: 750px) and (prefers-reduced-motion: no-preference) and (hover: hover)');
  corridor.style.setProperty('--distance', (photos.length * 68 + 100) + 'svh');
  let frame = 0;
  function update() {
    frame = 0;
    if (!media.matches || reading) return;
    const rect = corridor.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - stage.clientHeight)));
    const camera = progress * (photos.length - .65) - .12;
    stage.style.perspectiveOrigin = (50 + Math.sin(camera * 1.7) * 4) + "% 47%";
    buttons.forEach((button, i) => {
      const depth = i - camera;
      const opacity = Math.max(0, Math.min(1, 1.8 + depth * 2.8, 1.32 - depth * .32));
      const wall = i % 2 ? -1 : 1;
      const yaw = wall * (12 + Math.min(1,Math.abs(depth)) * 13);
      button.style.transform = 'translateZ(' + (-depth * 680) + 'px) rotateY(' + yaw + 'deg)';
      button.style.opacity = opacity;
      button.style.visibility = opacity < .05 ? 'hidden' : 'visible';
      button.style.zIndex = buttons.length - i;
    });
  }
  function schedule() { if (!frame && media.matches) frame = requestAnimationFrame(update); }
  function mode() {
    section.classList.toggle('spatial', media.matches);
    buttons.forEach(button => button.removeAttribute('style'));
    update();
  }
  // Keyboard visitors get every photograph in reading order as soon as focus enters the archive.
  let reading = false;
  section.addEventListener('focusin', event => {
    if (event.target.matches('button:focus-visible') && !reading) {
      reading = true;
      section.classList.remove('spatial');
      buttons.forEach(button => button.removeAttribute('style'));
    }
  });
  window.addEventListener('scroll', () => { if (!reading) schedule(); }, { passive: true });
  window.addEventListener('resize', () => { if (!reading) schedule(); });
  media.addEventListener('change', () => { reading = false; mode(); });
  mode();
}
