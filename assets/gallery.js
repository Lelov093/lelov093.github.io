(() => {
  const collection = [...document.querySelectorAll('.artwork')];
  const featured = [...document.querySelectorAll('.art-track [data-work]')]
    .map(link => document.getElementById(link.dataset.work)).filter(Boolean);
  if (!featured.length) return;

  const local = (zh, en) => document.documentElement.lang.startsWith('zh') ? zh : en;
  const wrap = (i, count) => (i % count + count) % count;
  const formatCount = (i, n) => [i + 1, n].map(value => String(value).padStart(2, '0')).join(' / ');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const feature = document.querySelector('.featured-art');
  const viewport = feature.querySelector('.art-window');
  const track = feature.querySelector('.art-track');
  const play = feature.querySelector('[data-play]');
  const caption = feature.querySelector('.art-caption');
  const viewer = document.querySelector('.art-viewer');
  const stage = viewer.querySelector('.viewer-stage');
  const image = stage.querySelector('img');
  const zoom = viewer.querySelector('[data-zoom]');
  const requested = new URLSearchParams(location.search).get('work');
  const initial = featured.findIndex(work => work.id === requested);
  let position = featured.length + Math.max(initial, 0);
  let playing = !reduced.matches && (initial >= 0 || !requested);
  let visible = true;
  let hovered = false;
  let explicitPlay = false;
  let timer;
  let drag;
  let suppressClick = false;
  let viewing;
  let origin;
  let openingMotion;
  let returnTimer;
  const current = () => featured[wrap(position, featured.length)];

  // A copy on each side keeps the adjacent artwork visible at either end of the loop.
  const slides = [...featured, ...featured, ...featured].map(work => {
    const link = work.querySelector('a').cloneNode(true);
    link.className = 'art-slide';
    link.removeAttribute('aria-labelledby');
    link.setAttribute('aria-label', work.dataset.label);
    link.draggable = false;
    const thumb = link.querySelector('img');
    thumb.loading = 'eager';
    thumb.draggable = false;
    thumb.srcset = thumb.src + ' ' + thumb.width + 'w, ' + link.href + ' ' + link.dataset.width + 'w';
    thumb.sizes = '(max-width: 700px) 82vw, (max-width: 1380px) 66vw, 900px';
    return link;
  });

  function schedule() {
    clearTimeout(timer);
    play.textContent = playing ? local('暂停', 'Pause') : local('播放', 'Play');
    caption.setAttribute('aria-live', playing ? 'off' : 'polite');
    const interacting = hovered || feature.contains(document.activeElement);
    if (playing && visible && (explicitPlay || !interacting) &&
        !document.hidden && !viewer.open && !drag) {
      timer = setTimeout(() => step(1), 7000);
    }
  }

  function linkLanguageTo(work) {
    for (const link of document.querySelectorAll('.languages a')) {
      const target = new URL(link.href);
      target.searchParams.set('work', work.id);
      link.href = target;
    }
  }

  function render(instant = false) {
    if (track.contains(document.activeElement) && document.activeElement !== slides[position]) {
      viewport.focus({preventScroll: true});
    }
    track.classList.toggle('instant', instant);
    track.style.setProperty('--position', position);
    track.style.removeProperty('--drag');
    slides.forEach((slide, i) => {
      const active = i === position;
      slide.classList.toggle('current', active);
      slide.classList.toggle('entry', active && current().id === requested);
      slide.tabIndex = active ? 0 : -1;
      slide.setAttribute('aria-hidden', String(!active));
    });
    if (instant) track.getBoundingClientRect();
    caption.querySelector('strong').textContent = current().dataset.label;
    caption.querySelector('.art-count').textContent = formatCount(featured.indexOf(current()), featured.length);
    linkLanguageTo(current());
    schedule();
  }

  function centerCopies() {
    const center = featured.length + featured.indexOf(current());
    if (center === position) return;
    position = center;
    render(true);
  }

  function step(direction, manual = false) {
    if (manual) playing = false;
    centerCopies();
    position += direction;
    render(reduced.matches);
  }

  track.addEventListener('transitionend', event => {
    if (event.target === track && event.propertyName === 'transform' && !drag) centerCopies();
  });
  feature.querySelector('[data-prev]').onclick = () => step(-1, true);
  feature.querySelector('[data-next]').onclick = () => step(1, true);
  play.onclick = () => {
    playing = !playing;
    explicitPlay = playing;
    schedule();
  };
  viewport.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1, true);
      viewport.focus({preventScroll: true});
    }
    if (e.key === 'Enter' && e.target === viewport) openViewer(current(), 'carousel');
  });
  feature.addEventListener('pointerenter', e => { hovered = e.pointerType === 'mouse'; explicitPlay = false; schedule(); });
  feature.addEventListener('pointerleave', () => { hovered = false; schedule(); });
  feature.addEventListener('focusin', () => { explicitPlay = false; schedule(); });
  feature.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => { if (reduced.matches) playing = false; schedule(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(feature);
  }

  viewport.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = {id: e.pointerId, x: e.clientX, y: e.clientY, active: false};
    suppressClick = false;
    clearTimeout(timer);
  });
  viewport.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.active) {
      if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(e.clientY - drag.y)) return;
      drag.active = true;
      viewport.setPointerCapture(e.pointerId);
      centerCopies();
      track.classList.add('instant');
    }
    track.style.setProperty('--drag', dx + 'px');
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const active = drag.active;
    drag = null;
    if (!active) { schedule(); return; }
    suppressClick = true;
    if (e.type === 'pointerup' && Math.abs(dx) > 34) step(dx > 0 ? -1 : 1, true);
    else render(reduced.matches);
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  track.addEventListener('click', e => {
    const link = e.target.closest('.art-slide');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (suppressClick) { suppressClick = false; return; }
    const delta = slides.indexOf(link) - position;
    if (delta) step(Math.sign(delta), true);
    else openViewer(current(), 'carousel');
  });

  function setZoom(enabled) {
    stage.classList.toggle('zoomed', enabled);
    zoom.textContent = enabled ? local('适应窗口', 'Fit to screen') : local('放大', 'Zoom in');
    zoom.setAttribute('aria-pressed', String(enabled));
    stage.scrollTo(0, 0);
  }
  function showArt(work) {
    openingMotion?.cancel();
    viewing = work;
    const source = work.querySelector('a');
    image.src = source.href;
    image.alt = source.querySelector('img').alt;
    image.width = Number(source.dataset.width);
    image.height = Number(source.dataset.height);
    stage.style.setProperty('--native-width', source.dataset.width + 'px');
    const group = work.closest('.art-group');
    const fromCarousel = origin === 'carousel';
    const sequence = fromCarousel ? featured : [...group.querySelectorAll('.artwork')];
    viewer.querySelector('h2').textContent = fromCarousel ? work.dataset.label : group.querySelector('h3').textContent;
    viewer.querySelector('.viewer-count').textContent = formatCount(sequence.indexOf(work), sequence.length);
    setZoom(false);
  }
  function openViewer(work, from) {
    origin = from;
    playing = false;
    const source = from === 'carousel' ? slides[position] : work.querySelector('a');
    const start = source.querySelector('img').getBoundingClientRect();
    viewer.showModal();
    showArt(work);
    schedule();
    if (!reduced.matches && image.animate && start.width) {
      const end = image.getBoundingClientRect();
      if (end.width && end.height) {
        const dx = start.left + start.width / 2 - end.left - end.width / 2;
        const dy = start.top + start.height / 2 - end.top - end.height / 2;
        const scale = Math.min(start.width / end.width, start.height / end.height, 1);
        openingMotion = image.animate([
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')' },
          { transform: 'none' }
        ], { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
    }
  }
  for (const work of collection) {
    work.querySelector('a').addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openViewer(work, 'grid');
    });
  }
  function advanceViewer(delta) {
    const sequence = origin === 'carousel' ? featured : collection;
    showArt(sequence[wrap(sequence.indexOf(viewing) + delta, sequence.length)]);
  }
  viewer.querySelector('[data-prev]').onclick = () => advanceViewer(-1);
  viewer.querySelector('[data-next]').onclick = () => advanceViewer(1);
  viewer.querySelector('[data-close]').onclick = () => viewer.close();
  zoom.onclick = () => setZoom(!stage.classList.contains('zoomed'));
  image.onclick = zoom.onclick;
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (stage.classList.contains('zoomed')) return;
      e.preventDefault();
      advanceViewer(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  viewer.addEventListener('close', () => {
    const idx = featured.indexOf(viewing);
    let target;
    if (origin === 'carousel' && idx >= 0) {
      position = featured.length + idx;
      render(true);
      target = slides[position];
    } else {
      target = viewing.querySelector('a');
      linkLanguageTo(viewing);
      collection.forEach(work => work.classList.remove('returned'));
      clearTimeout(returnTimer);
      const destination = viewing;
      destination.classList.add('returned');
      returnTimer = setTimeout(() => destination.classList.remove('returned'), 1400);
    }
    target.scrollIntoView({block: 'nearest', behavior: 'instant'});
    target.focus({preventScroll: true});
    schedule();
  });

  track.replaceChildren(...slides);
  render(true);
  feature.dataset.ready = '';
  const gridEntry = collection.find(work => work.id === requested);
  if (gridEntry && initial < 0) {
    linkLanguageTo(gridEntry);
    gridEntry.querySelector('a').focus();
  }
  window.addEventListener('pageshow', schedule);
  window.addEventListener('pagehide', () => clearTimeout(timer));
})();
