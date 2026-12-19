(() => {
  const collection = [...document.querySelectorAll('.artwork')];
  const stills = [...document.querySelectorAll('.film-still')];
  const root = document.documentElement;
  const tabs = [...document.querySelectorAll('.vw-tabs button')];
  const language = document.querySelector('.lang');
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
  const stage = viewer.querySelector('.viewer-surface');
  const image = stage.querySelector('img');
  const copy = viewer.querySelector('[data-copy]');
  const status = viewer.querySelector('[role="status"]');
  const shareLink = viewer.querySelector('.viewer-share input');
  const requested = new URLSearchParams(location.search).get('work');
  const gridEntry = collection.find(work => work.id === requested);
  const initial = featured.indexOf(gridEntry);
  let position = featured.length + Math.max(initial, 0);
  let playing = false;
  let visible = true;
  let hovered = false;
  let explicitPlay = false;
  let timer;
  let drag;
  let suppressClick = false;
  let viewing;
  let origin;
  let sequence;
  let openingMotion;
  let returnTimer;
  let feedbackTimer;
  const current = () => featured[wrap(position, featured.length)];

  const groups = [...document.querySelectorAll('.art-group')];
  const groupOf = work => work.closest('.art-group');
  const series = group => collection.filter(work => groupOf(work) === group);
  const groupName = group => group.querySelector('h3').lastChild.textContent.trim();
  const titles = new Map(stills.map(work => [work, work.dataset.label]));
  const setIcon = (button, name) => button.querySelector('use').setAttribute('href', '/assets/atlas-icons.svg#' + name);
  function buttonIn(parent, label, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.onclick = onClick;
    parent.append(button);
    return button;
  }
  function labelWithIcon(label, name, className) {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = label;
    const icon = viewer.querySelector('[data-fit] svg').cloneNode(true);
    span.append(icon);
    setIcon(span, name);
    return span;
  }

  const filters = document.querySelector('.filters');
  let filter = null;
  const filterButtons = [null, ...groups].map(group => {
    const label = group ? groupName(group) : local('全部', 'All');
    const button = buttonIn(filters, label, () => filterBy(group));
    button.textContent = label;
    return button;
  });
  function filterBy(group) {
    filter = group;
    groups.forEach(item => item.hidden = !!group && item !== group);
    filterButtons.forEach((button, index) => button.setAttribute('aria-pressed', index === groups.indexOf(group) + 1));
    document.querySelector('.total').textContent = (group ? series(group) : collection).length + local(' 幅', ' works');
  }
  filterBy(null);
  for (const group of groups) {
    series(group).forEach((work, i) => {
      const title = work.dataset.label || groupName(group) + ' ' + String(i + 1).padStart(2, '0');
      titles.set(work, title);
      work.querySelector('a').append(labelWithIcon(title, 'expand', 'art-label'));
    });
  }

  // Stars are drawn once, behind the featured artwork in night mode.
  const sky = feature.querySelector('canvas');
  sky.width = 1800;
  sky.height = 1100;
  const ctx = sky.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ddeeff';
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * sky.width;
      const y = Math.random() * sky.height;
      ctx.globalAlpha = .18 + Math.random() * .72;
      ctx.beginPath();
      ctx.arc(x, y, .4 + Math.random() * 1.4, 0, Math.PI * 2);
      ctx.fill();
      if (i % 47 === 0) {
        ctx.fillRect(x - .5, y - 6, 1, 12);
        ctx.fillRect(x - 5, y - .5, 10, 1);
      }
    }
  }

  const dots = featured.map((work, i) =>
    buttonIn(feature.querySelector('.art-dots'), titles.get(work), () => step(i - featured.indexOf(current()), true))
  );
  // Shared caption space keeps the controls still when a longer title wraps.
  const labels = featured.map(work => {
    const label = document.createElement('span');
    label.textContent = work.dataset.label;
    caption.querySelector('strong').append(label);
    return label;
  });
  // A copy on each side keeps the adjacent artwork visible at either end of the loop.
  const slides = [...featured, ...featured, ...featured].map(work => {
    const link = work.querySelector('a').cloneNode(true);
    link.className = 'art-slide';
    link.removeAttribute('aria-labelledby');
    link.setAttribute('aria-label', work.dataset.label);
    link.draggable = false;
    const thumb = link.querySelector('img');
    thumb.draggable = false;
    link.querySelector('.art-label').replaceWith(labelWithIcon(local('全屏看图', 'Full view'), 'expand', 'expand-label'));
    link.style.aspectRatio = link.dataset.width + ' / ' + link.dataset.height;
    return link;
  });

  function schedule() {
    clearTimeout(timer);
    play.setAttribute('aria-label', playing ? local('暂停', 'Pause') : local('播放', 'Play'));
    setIcon(play, playing ? 'pause' : 'play');
    caption.setAttribute('aria-live', playing ? 'off' : 'polite');
    const interacting = hovered || feature.contains(document.activeElement);
    if (playing && visible && root.dataset.gallery === 'images' && (explicitPlay || !interacting) &&
        !document.hidden && !viewer.open && !drag) {
      timer = setTimeout(() => step(1), 7000);
    }
  }

  function linkLanguageTo(work) {
    if (root.dataset.gallery !== 'images') return;
    const target = new URL(language.href);
    target.searchParams.delete('light');
    target.hash = '';
    target.searchParams.set('work', work.id);
    language.href = target;
  }

  function selectWork(work) {
    const url = new URL(location.href);
    url.searchParams.delete('light');
    url.searchParams.set('work', work.id);
    url.hash = '';
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  function render(instant = false) {
    if (track.contains(document.activeElement) && document.activeElement !== slides[position]) {
      viewport.focus({preventScroll: true});
    }
    track.classList.toggle('instant', instant);
    const center = slides[position];
    track.style.setProperty('--center', center.offsetLeft + center.offsetWidth / 2 + 'px');
    track.style.removeProperty('--drag');
    slides.forEach((slide, i) => {
      const active = i === position;
      if (active && root.dataset.gallery === 'images') {
        const thumb = slide.querySelector('img');
        if (!thumb.srcset) {
          thumb.sizes = '(max-width: 700px) 84vw, (max-width: 850px) 72vw, min(65vw, 96svh, 1320px)';
          thumb.srcset = thumb.src + ' ' + thumb.getAttribute('width') + 'w, ' + slide.href + ' ' + slide.dataset.width + 'w';
          thumb.loading = 'eager';
        }
      }
      slide.classList.toggle('current', active);
      slide.tabIndex = active ? 0 : -1;
      slide.setAttribute('aria-hidden', String(!active));
    });
    if (instant && feature.hasAttribute('data-ready')) track.getBoundingClientRect();
    dots.forEach((dot, i) => {
      const active = featured[i] === current();
      dot.setAttribute('aria-pressed', active);
      labels[i].hidden = !active;
    });
    feature.querySelector('.ambient').src = current().querySelector('img').src;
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
    if (manual || new URLSearchParams(location.search).has('work')) selectWork(current());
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
  feature.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1, true);
      viewport.focus({preventScroll: true});
    }
    if (e.key === 'Enter' && e.target === viewport) {
      e.preventDefault();
      openViewer(current(), 'carousel');
    }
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

  // Zoom is relative to the fitted image. Keep the point under the pointer still.
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  function setZoom(value, x = 0, y = 0) {
    openingMotion?.cancel();
    const next = Math.max(1, Math.min(5, value));
    const limitX = Math.max(0, (image.clientWidth * next - stage.clientWidth) / 2);
    const limitY = Math.max(0, (image.clientHeight * next - stage.clientHeight) / 2);
    offsetX = Math.min(limitX, Math.max(-limitX, x + (offsetX - x) * next / scale));
    offsetY = Math.min(limitY, Math.max(-limitY, y + (offsetY - y) * next / scale));
    scale = next;
    image.style.transform = 'translate(' + offsetX + 'px,' + offsetY + 'px) scale(' + scale + ')';
    stage.classList.toggle('zoomed', scale > 1);
    viewer.querySelector('[data-percent]').textContent = Math.round(scale * 100) + '%';
  }
  function pointerZoom(value, x, y) {
    const bounds = stage.getBoundingClientRect();
    setZoom(value, x - bounds.left - bounds.width / 2, y - bounds.top - bounds.height / 2);
  }
  viewer.querySelector('[data-plus]').onclick = () => setZoom(scale * 1.25);
  viewer.querySelector('[data-minus]').onclick = () => setZoom(scale / 1.25);
  viewer.querySelector('[data-fit]').onclick = viewer.querySelector('[data-percent]').onclick = () => setZoom(1);
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    pointerZoom(scale * Math.exp(-e.deltaY * .0018), e.clientX, e.clientY);
  }, {passive: false});

  const pointers = new Map();
  let start, pinch, lastTap;
  const distance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    if (pointers.size === 1) start = e;
    else {
      start = null;
      lastTap = null;
      pinch = distance(...pointers.values());
    }
  });
  stage.addEventListener('pointermove', e => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    pointers.set(e.pointerId, e);
    if (pointers.size === 2) {
      const [a, b] = pointers.values();
      const span = distance(a, b);
      if (pinch) pointerZoom(scale * span / pinch, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      pinch = span;
    } else if (pointers.size === 1 && scale > 1) {
      offsetX += e.clientX - prev.clientX;
      offsetY += e.clientY - prev.clientY;
      setZoom(scale);
    }
  });
  stage.addEventListener('pointercancel', e => {
    pointers.delete(e.pointerId);
    start = lastTap = null;
  });
  stage.addEventListener('pointerup', e => {
    if (!pointers.delete(e.pointerId) || !start) return;
    const dx = e.clientX - start.clientX;
    if (scale === 1 && Math.abs(dx) > Math.max(36, Math.abs(e.clientY - start.clientY))) {
      advanceViewer(dx < 0 ? 1 : -1);
    } else if (distance(start, e) < 7) {
      if (lastTap && e.timeStamp - lastTap.timeStamp < 360 && distance(e, lastTap) < 25) {
        pointerZoom(scale > 1 ? 1 : 2, e.clientX, e.clientY);
        lastTap = null;
      } else lastTap = e;
    }
    start = null;
  });

  const fullscreen = viewer.querySelector('[data-fullscreen]');
  let enteredFullscreen = false;
  fullscreen.hidden = !document.fullscreenEnabled;
  document.addEventListener('fullscreenchange', () => {
    const active = !!document.fullscreenElement;
    if (!active) enteredFullscreen = false;
    setIcon(fullscreen, active ? 'minimize' : 'expand');
    fullscreen.setAttribute('aria-label', active ? local('退出全屏', 'Exit fullscreen') : local('浏览器全屏', 'Enter fullscreen'));
  });
  fullscreen.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await document.documentElement.requestFullscreen();
        enteredFullscreen = true;
      }
    } catch {
      status.textContent = local('浏览器无法切换全屏', 'Fullscreen unavailable');
    }
  };

  function quiet(enabled) {
    viewer.classList.toggle('quiet', enabled);
    const reveal = viewer.querySelector('[data-show]');
    reveal.hidden = !enabled;
    (enabled ? reveal : viewer.querySelector('[data-hide]')).focus({preventScroll: true});
  }
  viewer.querySelector('[data-hide]').onclick = () => quiet(true);
  viewer.querySelector('[data-show]').onclick = () => quiet(false);

  function clearFeedback() {
    clearTimeout(feedbackTimer);
    status.textContent = '';
    shareLink.hidden = true;
  }
  copy.onclick = async () => {
    clearFeedback();
    const work = viewing;
    const url = new URL(location.pathname, location.href);
    if (scope === 'film') url.hash = work.id;
    else url.searchParams.set('work', work.id);
    try {
      await navigator.clipboard.writeText(url.href);
      if (!viewer.open || viewing !== work) return;
      status.textContent = local('链接已复制', 'Link copied');
      feedbackTimer = setTimeout(clearFeedback, 2200);
    } catch {
      if (!viewer.open || viewing !== work) return;
      status.textContent = local('请手动复制下方链接', 'Copy the link below');
      shareLink.value = url.href;
      shareLink.hidden = false;
      shareLink.focus();
      shareLink.select();
    }
  };
  const strip = viewer.querySelector('.viewer-strip');
  const ranges = viewer.querySelectorAll('[data-range]');
  let scope;
  function thumbnails() {
    const max = strip.clientWidth < 530 ? 5 : 9;
    const start = Math.max(0, Math.min(sequence.length - max, sequence.indexOf(viewing) - Math.floor(max / 2)));
    const focused = strip.contains(document.activeElement);
    strip.replaceChildren();
    for (const work of sequence.slice(start, start + max)) {
      const button = buttonIn(strip, titles.get(work), () => showArt(work));
      const thumbnail = new Image();
      thumbnail.src = work.querySelector('img').src;
      thumbnail.alt = '';
      button.append(thumbnail);
      button.setAttribute('aria-pressed', work === viewing);
      if (focused && work === viewing) button.focus({preventScroll: true});
    }
  }
  function browse(next) {
    scope = next;
    sequence = scope === 'film' ? stills : scope === 'featured' ? featured : scope === 'series' ? series(groupOf(viewing)) : collection;
    for (const button of ranges) {
      button.hidden = scope === 'film' || (button.dataset.range === 'featured' && !featured.includes(viewing));
      button.setAttribute('aria-pressed', button.dataset.range === scope);
    }
    viewer.querySelector('.viewer-count').textContent = formatCount(sequence.indexOf(viewing), sequence.length);
    thumbnails();
  }
  ranges.forEach(button => button.onclick = () => browse(button.dataset.range));

  function showArt(work) {
    lastTap = null;
    clearFeedback();
    viewing = work;
    if (scope !== 'film') {
      selectWork(work);
      linkLanguageTo(work);
    }
    const source = work.querySelector('a');
    const thumb = source.querySelector('img');
    image.src = source.href;
    image.style.aspectRatio = source.dataset.width + ' / ' + source.dataset.height;
    image.alt = thumb.alt;
    image.width = Number(source.dataset.width);
    image.height = Number(source.dataset.height);
    viewer.querySelector('.ambient').src = thumb.src;
    viewer.querySelector('h2').textContent = titles.get(work);
    const seriesName = scope === 'film' ? work.dataset.time + '　' : work.dataset.label ? groupName(groupOf(work)) + '　' : '';
    viewer.querySelector('.viewer-title span').textContent = seriesName + source.dataset.width + ' × ' + source.dataset.height;
    setZoom(1);
    browse(scope);
  }
  function openViewer(work, from) {
    origin = from;
    scope = from === 'film' ? 'film' : from === 'carousel' ? 'featured' : filter ? 'series' : 'all';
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
  for (const work of [...collection, ...stills]) {
    work.querySelector('a').addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openViewer(work, stills.includes(work) ? 'film' : 'grid');
    });
  }
  function advanceViewer(delta) {
    showArt(sequence[wrap(sequence.indexOf(viewing) + delta, sequence.length)]);
  }
  viewer.querySelector('[data-prev]').onclick = () => advanceViewer(-1);
  viewer.querySelector('[data-next]').onclick = () => advanceViewer(1);
  viewer.querySelector('[data-close]').onclick = () => viewer.close();
  viewer.addEventListener('keydown', e => {
    if (e.target === shareLink || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '=') setZoom(scale * 1.25);
    if (e.key === '-') setZoom(scale / 1.25);
    if (e.key === '0') setZoom(1);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      advanceViewer(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  function focusArtwork(work, block) {
    collection.forEach(item => item.classList.remove('returned'));
    clearTimeout(returnTimer);
    work.classList.add('returned');
    returnTimer = setTimeout(() => work.classList.remove('returned'), 1400);
    const target = work.querySelector('a');
    target.scrollIntoView({block, behavior: 'instant'});
    target.focus({preventScroll: true});
  }

  viewer.addEventListener('close', () => {
    if (enteredFullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    viewer.classList.remove('quiet');
    viewer.querySelector('[data-show]').hidden = true;
    pointers.clear();
    clearFeedback();
    if (origin === 'film') {
      if (root.dataset.gallery === 'films') focusArtwork(viewing, 'nearest');
      return;
    }
    if (root.dataset.gallery !== 'images') return;
    const idx = featured.indexOf(viewing);
    if (origin === 'carousel' && idx >= 0) {
      position = featured.length + idx;
      render(true);
      slides[position].scrollIntoView({block: 'nearest', behavior: 'instant'});
      slides[position].focus({preventScroll: true});
    } else {
      if (filter && filter !== groupOf(viewing)) filterBy(null);
      focusArtwork(viewing, 'nearest');
    }
    schedule();
  });

  // Keep the carousel and filter alive across section changes, but never run
  // the hidden slideshow or let it replace a film link.
  function syncSection() {
    const section = worksSection();
    if (section !== root.dataset.gallery && viewer.open) viewer.close();
    root.dataset.gallery = section;
    tabs.forEach(tab => tab.setAttribute('aria-pressed', tab.dataset.section === section));
    if (section === 'images') {
      const id = new URLSearchParams(location.search).get('work');
      const work = collection.find(item => item.id === id);
      if (featured.includes(work)) position = featured.length + featured.indexOf(work);
      render(true);
      if (work) linkLanguageTo(work);
    } else {
      playing = false;
      schedule();
      const target = new URL(language.href);
      target.searchParams.delete('work');
      target.hash = location.hash.startsWith('#sakura-') ? location.hash : 'films';
      language.href = target;
    }
    document.dispatchEvent(new Event('works-section'));
  }
  for (const tab of tabs) {
    tab.onclick = () => {
      if (tab.dataset.section === root.dataset.gallery) return;
      history.pushState(null, '', location.pathname + '#' + tab.dataset.section);
      syncSection();
    };
  }
  // A carousel selection can replace #images with ?work=… . Back then
  // changes only the query string, so a hashchange listener would miss it.
  window.addEventListener('popstate', syncSection);
  track.replaceChildren(...slides);
  syncSection();
  feature.dataset.ready = '';
  // Widths differ for landscape formats, so re-centre after each change in viewport size.
  new ResizeObserver(() => {
    const active = slides[position];
    track.classList.add('instant');
    track.style.setProperty('--center', active.offsetLeft + active.offsetWidth / 2 + 'px');
  }).observe(viewport);
  new ResizeObserver(() => {
    if (!viewer.open) return;
    if (scale > 1) setZoom(scale);
    thumbnails();
  }).observe(stage);
  if (gridEntry && initial < 0) {
    linkLanguageTo(gridEntry);
    if (!location.hash) requestAnimationFrame(() => focusArtwork(gridEntry, 'center'));
  }
  window.addEventListener('pageshow', schedule);
  window.addEventListener('pagehide', () => clearTimeout(timer));
})();
