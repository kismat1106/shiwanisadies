export function initChapters(sequence) {
  const articles = [...sequence.querySelectorAll('.chapter')];
  const stage = sequence.querySelector('.chapter-stage');
  const nav = sequence.querySelector('nav');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let active = 0, frame = 0;
  const clamp = value => Math.min(1, Math.max(0, value));
  const distance = () => sequence.offsetHeight - stage.offsetHeight;
  function show(index) {
    if (!motion.matches) return articles[index].scrollIntoView();
    scrollTo(0, scrollY + sequence.getBoundingClientRect().top + distance() * index / (articles.length - 1));
    update();
  }
  function update() {
    frame = 0;
    if (!motion.matches) return;
    const position = clamp(-sequence.getBoundingClientRect().top / distance()) * (articles.length - 1);
    active = Math.round(position);
    articles.forEach((article, i) => {
      const enter = clamp((i - position - .20) / .60);
      const leave = clamp((position - i - .20) / .60);
      article.style.setProperty('--enter', enter);
      article.style.setProperty('--leave', leave);
      article.style.setProperty('--seen', enter < 1 && leave < 1 ? 'visible' : 'hidden');
      article.inert = active !== i;
      article.querySelector('img').style.viewTransitionName = active === i ? 'collection-art' : '';
    });
    nav.firstElementChild.disabled = active === 0;
    nav.lastElementChild.disabled = active === articles.length - 1;
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  function mode() {
    sequence.classList.toggle('choreographed', motion.matches);
    nav.hidden = !motion.matches;
    articles.forEach(article => { article.inert = false; });
    update();
  }
  function hash() {
    const i = articles.findIndex(article => '#' + article.id === location.hash);
    if (i >= 0) show(i);
  }
  nav.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (button) show(Math.max(0,Math.min(articles.length-1,active + (button.hasAttribute('data-back') ? -1 : 1))));
  });
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  addEventListener('hashchange', hash);
  addEventListener('pageshow', () => { if(location.hash.startsWith('#chapter-')) hash(); });
  motion.addEventListener('change', mode);
  mode();
}
