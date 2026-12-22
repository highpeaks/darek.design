// The opening of the home page: each scroll, swipe or arrow key shows the next words and picture.
(() => {
  // One gesture, one step. The opening is pinned, so moving the scroll position inside it is invisible: only the words and pictures change.
  const scene = document.querySelector('.scene'), pin = document.querySelector('.pin');
  const stage = document.querySelector('.stage'), parts = [...document.querySelectorAll('[data-s]')], last = 4;
  let on = 0, steppedAt = -1e4;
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
  const settle = () => scrollTo({ top: Math.round(on * room() / last), behavior: 'instant' });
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
  const step = (dir, now = performance.now()) => { if (!canStep(dir)) return; keepUp(now - steppedAt, on + dir); steppedAt = now; set(on + dir); settle(); };

  // While a wheel or finger gesture is running, momentum can't change the picture. Scrollbar and other jumps follow the position.
  let coasting = false, touching = false, timer;
  const coast = () => {
    coasting = true; clearTimeout(timer);
    timer = setTimeout(() => { if (touching) return coast(); coasting = false; if (inside()) settle(); }, 200);
  };
  const follow = () => {
    if (!pinned()) return;
    if (coasting) { coast(); if (scrollY < room() - 1) settle(); return; }
    const i = Math.max(0, Math.min(last, Math.round(scrollY / room() * last)));
    if (i !== on) { pace = 1; stage.style.setProperty('--k', 1); } // scrollbar and other jumps play at normal speed
    set(i);
  };
  addEventListener('scroll', follow, { passive: true }); addEventListener('resize', () => { aim(); follow(); }); aim(); follow();

  // A new push while the last one is still coasting: the scroll speed had dropped off, then clearly jumped again.
  let peak = 0, low = 0;
  const pushed = (now, size, dir) => {
    const again = now - wheelAt > 200 || dir !== wheelDir || (now - steppedAt > 180 && low < peak * .6 && size > low * 2 + 12);
    if (again || size > peak) peak = low = size; else low = Math.min(low, size);
    return again;
  };
  // Something kept going (a spinning mouse wheel, a held key): the second step comes after .6s, then every .3s.
  const spinning = (since) => since > (pace < 1 ? 300 : 600);

  // Wheel and trackpad. A new gesture starts after a pause, a change of direction, or a clear push during momentum.
  let wheelAt = 0, wheelDir = 0, wheelSize = 0, held = false;
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || !e.deltaY || !pinned() || e.target.closest('.menu, .case-studies')) return;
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

  // Touch: decide once per swipe, and leave pinch zoom alone.
  let startY = 0, swipe = '';
  pin.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; swipe = ''; touching = true; }, { passive: true });
  pin.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1 || visualViewport.scale > 1.01 || e.target.closest('.menu')) return;
    const moved = startY - e.touches[0].clientY;
    if (!swipe && moved) swipe = inside() && canStep(Math.sign(moved)) ? 'hold' : 'free';
    if (swipe === 'free') return coast();
    if (e.cancelable) e.preventDefault();
    if (swipe === 'hold' && Math.abs(moved) > 24) { step(Math.sign(moved)); swipe = 'done'; }
  }, { passive: false });
  for (const end of ['touchend', 'touchcancel']) addEventListener(end, () => { touching = false; }, { passive: true });
  document.addEventListener('touchmove', () => { if (!inside()) coast(); }, { passive: true });

  // Keyboard
  addEventListener('keydown', (e) => {
    const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!dir || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !inside() || !canStep(dir) || e.target.closest('nav, button, input, a')) return;
    e.preventDefault();
    if (!e.repeat || spinning(performance.now() - steppedAt)) step(dir);
  });
})();
