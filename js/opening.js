// The opening of the home page: each scroll, swipe or arrow key shows the next words and picture.
(() => {
  // One gesture, one step. The opening is pinned, so moving the scroll position inside it is invisible: only the words and pictures change.
  const scene = document.querySelector('.scene'), pin = document.querySelector('.pin');
  const stage = document.querySelector('.stage'), parts = [...document.querySelectorAll('[data-s]')], last = 4;
  let on = 0, steppedAt = -1e4, landedAt = -1e4; // landedAt: when a swipe last brought the opening back on screen
  // Where Darek stands, as fractions of the whole painting: left, top, width, height
  const spot = [.116492, .276730, .106594, .110063];
  const world = document.querySelector('.world');
  Object.assign(world.querySelector('.me').style, { left: spot[0] * 100 + '%', top: spot[1] * 100 + '%', width: spot[2] * 100 + '%', height: spot[3] * 100 + '%' });
  // Step 3 shows the whole painting, step 4 fills the frame with the close-up. On short phones the frame is shallower, so the crop favors the top and keeps Darek's head in.
  const aim = () => {
    const w = world.parentElement.clientWidth, h = world.parentElement.clientHeight, W = Math.max(w, h * 1600 / 1162), H = W * 1162 / 1600;
    world.style.width = W + 'px';
    const z = on === 4 ? Math.max(w / (spot[2] * W), h / (spot[3] * H)) : 1;
    const x = on === 4 ? w / 2 - (spot[0] + spot[2] / 2) * W * z : (w - W) / 2, y = on === 4 ? (h - spot[3] * H * z) * .15 - spot[1] * H * z : (h - H) * .8;
    world.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
  };
  const room = () => scene.offsetHeight - pin.offsetHeight;
  const pinned = () => getComputedStyle(pin).position === 'sticky';
  const inside = () => pinned() && scrollY <= room() + 1;
  const set = (i) => {
    on = i;
    for (let n = 0; n <= last; n++) stage.classList.toggle('s' + n, n === i);
    parts.forEach((el) => { const n = +el.dataset.s; el.classList.toggle('later', n > i); el.classList.toggle('past', +(el.dataset.e ?? n) < i); el.classList.toggle('on', n <= i && +(el.dataset.e ?? n) >= i); });
    aim();
  };
  const settle = () => {
    if (scrollY < 0) return coast(); // the page is bouncing at the top (Safari): let it finish
    scrollTo({ top: Math.round(on * room() / last), behavior: 'instant' });
  };
  const canStep = (dir) => on + dir >= 0 && on + dir <= last;
  // The animations keep up with the visitor: each one is timed to finish within the gap between their last two scrolls.
  let pace = 1;
  const keepUp = (gap, next) => {
    const length = next === last || on === last ? 1000 : 600; // the zoom is the long one
    pace = Math.max(.2, Math.min(1, gap * .9 / length));
    stage.style.setProperty('--k', pace);
    if (pace < 1) for (const a of stage.getAnimations({ subtree: true })) { // hurry along whatever is still playing
      const left = a.effect.getComputedTiming().endTime - a.currentTime;
      a.updatePlaybackRate(Math.max(1, left / (600 * pace)));
    }
  };
  const step = (dir, now = performance.now()) => { if (!canStep(dir)) return; keepUp(now - steppedAt, on + dir); steppedAt = now; landedAt = -1e4; set(on + dir); settle(); };

  // While a wheel gesture is running, momentum can't change the picture. Scrollbar and other jumps follow the position.
  let coasting = false, timer;
  const coast = () => {
    coasting = true; clearTimeout(timer);
    timer = setTimeout(() => { coasting = false; if (inside()) settle(); }, 200);
  };

  // iPhones and iPads don't tell the page about a finger that lands while the page is still gliding, so the swipes right after coming back up go unheard.
  // While the page moves by touch, the browser's own snapping stops it at one picture per swipe instead, and the picture follows the position.
  // It is off the rest of the time, because it shortens every glide on the page.
  const stops = Array.from({ length: last + 1 }, () => scene.appendChild(document.createElement('i')));
  const snap = (yes, first = 0) => { // first: the earliest picture it may stop at
    if (yes) {
      stops.forEach((el, n) => { el.style.top = Math.round(Math.max(n, first) * room() / last) + 'px'; });
      stops[last].style.height = document.body.offsetHeight - room() + 'px'; // the last one reaches the end of the page: inside a tall stop, scrolling is free
    }
    document.documentElement.classList.toggle('snapping', yes);
  };
  let touching = false, startY = 0, swipe = '', touchedAt = -1e4, liftedAt = -1e4;
  // The swipe that brings the opening back stops at the last picture, even if it overshoots for a moment.
  const landed = () => { landedAt = performance.now(); setTimeout(follow, 260); }; // then the position counts again
  const landing = () => swipe === 'below' || performance.now() - landedAt < 250;
  const byTouch = (moved, was) => {
    const now = performance.now();
    if (!touching && now - touchedAt > 1000) return false; // something else moved it, such as a tap on the clock
    touchedAt = now;
    if (past > 1 && moved > 0) snap(false);
    else if (swipe !== 'done' && (past < -1 || moved < 0 && past < innerHeight * .3)) snap(true, swipe === 'below' || now - liftedAt < 250 ? last : 0);
    if (was > 1 && parked && !touching && swipe !== 'near') { landed(); scrollTo({ top: room(), behavior: 'smooth' }); } // only a smooth scroll ends a glide on iPhones: an instant one is overrun
    return true;
  };
  let parked = true, past = 0, lastY = scrollY; // is the opening on screen, and if not, how far below it the visitor is
  const follow = () => {
    if (visualViewport.scale > 1.01) return; // zoomed in with two fingers: scrolling only looks around
    const moved = scrollY - lastY, was = past; lastY = scrollY;
    if (!pinned()) { parked = scrollY < scene.offsetHeight - pin.querySelector('.bar').offsetHeight; return; }
    past = scrollY - room(); parked = past <= 1;
    const touch = byTouch(moved, was);
    if (coasting && !touch) { coast(); if (scrollY < room() / 8 && on > 0) settle(); return; }
    const i = touch && landing() ? last : Math.max(0, Math.min(last, Math.round(scrollY / room() * last)));
    if (i === on) return;
    if (touch) { keepUp(performance.now() - steppedAt, i); steppedAt = performance.now(); }
    else { pace = 1; stage.style.setProperty('--k', 1); } // scrollbar and other jumps play at normal speed
    set(i);
  };
  // Turning or resizing the screen keeps the step, with nothing animating. A phone's address bar doesn't change the opening's size, so it is ignored.
  const measure = () => pin.offsetWidth + 'x' + pin.offsetHeight;
  let size = measure(), wake;
  const resized = () => {
    if (size === (size = measure())) return;
    stage.classList.add('still'); clearTimeout(wake); wake = setTimeout(() => stage.classList.remove('still'), 100);
    aim(); snap(false);
    if (!pinned()) return;
    if (parked) { coast(); settle(); } else if (inside()) scrollTo({ top: room() + past, behavior: 'instant' });
  };
  for (const move of ['scroll', 'scrollend']) addEventListener(move, follow, { passive: true }); addEventListener('resize', resized); aim(); follow();

  // A new push while the last one is still coasting: the scroll speed had dropped off, then clearly jumped again.
  let peak = 0, low = 0;
  const pushed = (now, size, dir) => {
    const again = now - wheelAt > 200 || dir !== wheelDir || (now - steppedAt > 180 && low < peak * .6 && size > low * 2 + 12);
    if (again || size > peak) peak = low = size; else low = Math.min(low, size);
    return again;
  };
  // Something kept going (a spinning mouse wheel, a held key): the second step comes after .6s, then every .3s.
  const spinning = (since) => since > (pace < 1 ? 300 : 600);

  // An open menu holds the page still. If the menu is taller than the screen, it scrolls instead.
  const menu = pin.querySelector('.menu');
  const menuHolds = (e) => {
    const list = e.target.closest('.menu, .case-studies');
    if (!pinned() || !(list || menu.offsetHeight)) return false;
    if (e.cancelable && !(list && list.scrollHeight > list.clientHeight)) e.preventDefault();
    return true;
  };

  // Wheel and trackpad. A new gesture starts after a pause, a change of direction, or a clear push during momentum.
  let wheelAt = 0, wheelDir = 0, wheelSize = 0, held = false;
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || !e.deltaY || !pinned() || menuHolds(e)) return;
    touchedAt = -1e4; snap(false);
    const now = e.timeStamp /* when it happened, so a slow page can't split one gesture in two */, dir = Math.sign(e.deltaY), size = Math.abs(e.deltaY) * (e.deltaMode ? 16 : 1);
    const since = now - steppedAt, notch = size >= 48 && size === wheelSize;
    const push = pushed(now, size, dir);
    const fresh = (push && since > (dir === wheelDir ? 150 : 400)) || (notch && spinning(since)) || (since > 800 && size > wheelSize * 1.5 + 6);
    wheelAt = now; wheelDir = dir; wheelSize = size;
    if (!inside()) {
      if (scrollY + e.deltaY >= room()) { held = false; coast(); return; }
      held = true; steppedAt = now; set(last); settle(); // coming back up: stop at the last picture
    } else if (fresh) { held = canStep(dir); step(dir, now); }
    coast();
    if (held && e.cancelable) e.preventDefault();
  }, { passive: false });

  // Touch: one swipe, one step. A swipe that starts while the page rests on a picture is handled here; for all others the snapping above does it.
  const resting = () => inside() && Math.abs(scrollY - Math.round(scrollY / room() * last) * room() / last) < 2;
  addEventListener('touchstart', (e) => {
    startY = e.touches[0].clientY; touching = true; landedAt = -1e4;
    swipe = past > 48 ? 'below' : past > 1 ? 'near' : resting() ? 'new' : '';
    if (swipe) snap(false);
  }, { passive: true });
  pin.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1 || visualViewport.scale > 1.01 || menuHolds(e)) return;
    const moved = startY - e.touches[0].clientY, dir = Math.sign(moved);
    if (swipe === 'near' && dir < 0) snap(true);
    if (!e.cancelable || !inside()) return;
    if (swipe === 'new' && canStep(dir) || swipe === 'done') e.preventDefault(); // at either end the page scrolls by itself
    if (swipe === 'new' && canStep(dir) && Math.abs(moved) > 24) { swipe = 'done'; step(dir, e.timeStamp); }
  }, { passive: false });
  for (const end of ['touchend', 'touchcancel']) addEventListener(end, () => {
    touching = false; touchedAt = performance.now();
    if (swipe === 'below' && inside()) { liftedAt = touchedAt; landed(); }
    if (swipe !== 'near') swipe = '';
  }, { passive: true });

  // Keyboard
  addEventListener('keydown', (e) => {
    const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!dir || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !inside() || !canStep(dir) || e.target.closest('nav, button, input, a')) return;
    e.preventDefault();
    if (!e.repeat || spinning(performance.now() - steppedAt)) step(dir);
  });
})();
