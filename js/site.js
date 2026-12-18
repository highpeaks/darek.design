// Menu, scrolling strips, reduced motion and analytics. Nothing here needs editing for new content.
(() => {
  const menu = document.querySelector('#menu');
  const openButton = document.querySelector('.open-menu');
  const closeButton = document.querySelector('.close-menu');
  const setMenu = (open) => {
    menu.hidden = !open;
    openButton.setAttribute('aria-expanded', String(open));
    (open ? closeButton : openButton).focus({ preventScroll: true });
  };
  if (menu) {
    openButton.addEventListener('click', () => setMenu(true));
    closeButton.addEventListener('click', () => setMenu(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
    document.addEventListener('click', (e) => {
      if (!menu.hidden && !menu.contains(e.target) && e.target !== openButton) { menu.hidden = true; openButton.setAttribute('aria-expanded', 'false'); }
    });
  }

  // Desktop menu: "Case studies" panel
  const caseButton = document.querySelector('.case-studies-button');
  const casePanel = document.querySelector('#case-studies');
  if (caseButton) {
    const setPanel = (open) => { casePanel.hidden = !open; caseButton.setAttribute('aria-expanded', String(open)); };
    const inside = (el) => caseButton.contains(el) || casePanel.contains(el);
    caseButton.addEventListener('click', () => setPanel(casePanel.hidden));
    document.addEventListener('click', (e) => { if (!inside(e.target)) setPanel(false); });
    document.addEventListener('focusin', (e) => { if (!inside(e.target)) setPanel(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !casePanel.hidden) { setPanel(false); caseButton.focus(); }
    });
    addEventListener('pageshow', () => setPanel(false)); // closed again after the Back button
  }

  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PIXELS_PER_SECOND = 75;

  const startMarquee = (marquee) => {
    const track = marquee.querySelector('.marquee-track');
    const list = track.querySelector('ul');
    track.querySelectorAll('[aria-hidden]').forEach((copy) => copy.remove());
    marquee.classList.remove('is-moving');
    if (lessMotion || getComputedStyle(track).display === 'block') return; // stacked on phones
    const width = list.getBoundingClientRect().width;
    if (!width) return;
    const copies = Math.ceil(marquee.clientWidth / width);
    for (let i = 0; i < copies; i++) {
      const copy = list.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('img').forEach((img) => { img.alt = ''; });
      track.append(copy);
    }
    marquee.style.setProperty('--loop', `${width}px`);
    marquee.style.setProperty('--time', `${width / PIXELS_PER_SECOND}s`);
    marquee.classList.add('is-moving');
  };
  const marquees = [...document.querySelectorAll('.marquee')];
  const startAll = () => marquees.forEach(startMarquee);
  if (marquees.length) {
    startAll();
    addEventListener('load', startAll);
    let lastWidth = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; startAll(); } });
  }

  if (lessMotion) {
    document.querySelectorAll('video[autoplay]').forEach((v) => { v.autoplay = false; v.pause(); v.controls = true; });
  }

  // Google Analytics, only on the real site (never in the local preview).
  if (/(^|\.)darek\.design$/.test(location.hostname)) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('consent', 'default', { ad_storage: 'denied', analytics_storage: 'denied' });
    gtag('js', new Date());
    gtag('config', 'G-E7KF7LD9E7');
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=G-E7KF7LD9E7';
    document.head.append(s);
  }
})();
