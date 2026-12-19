(() => {
  const root = document.documentElement;
  const cinema = document.getElementById('vw-cinema');
  const one = (s) => cinema.querySelector(s);
  const all = (s) => [...cinema.querySelectorAll(s)];
  const local = (zh, en) => (root.lang.startsWith('zh') ? zh : en);
  const svg = (name, attr = {}) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
    return e;
  };

  const social = window.lelovSocial;
  for (const section of all('[data-social-work]')) {
    const services = section.querySelector('.vw-services');
    const destinations = social?.works[section.dataset.socialWork];
    for (const [key, href] of Object.entries(destinations || {})) {
      const platform = social.platforms[key];
      if (!platform || !href) continue;
      const link = document.createElement('a');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.dataset.platform = key;
      const icon = svg('svg', { class: 'vw-ico', viewBox: '0 0 24 24', 'aria-hidden': 'true' });
      icon.append(svg('use', { href: '#vw-' + key }));
      link.append(icon, local(platform.zh, platform.en));
      services.append(link);
    }
    section.hidden = !services.childElementCount;
  }
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const replay = one('.vw-replay');
  const active = () => root.dataset.gallery === 'films';
  let anim = 0,
    seen = false,
    drawTitle;
  // A shooting star passes over the lettering, then a petal lands in the water.
  const recipes = {
    dew: {
      flight: 'M455 22C432 49 342 24 350 77S300 102 310 144',
      comet: 'M225 79C286 28 391 7 456 19',
      land: 310,
      y: 144,
      angle: 69,
      sx: 1.03,
      sy: 0.69,
      ring: 77,
    },
  };
  const clamp = (x) => Math.max(0, Math.min(x, 1)),
    ease = (x) => x * x * (3 - 2 * x);
  function prepareTitle(group) {
    const conf = recipes.dew;

    const [strokes, ornaments, pool] = ['.strokes', '.tracery', '.pool'].map((k) => group.querySelector(k));
    const glow = svg('g', { color: 'var(--gold)' });
    const comet = svg('path', {
      d: conf.comet,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2.2,
      'stroke-linecap': 'round',
    });
    const beam = svg('use', { href: '#sk-star' });
    glow.append(comet, beam);
    const flight = svg('path', { d: conf.flight, fill: 'none', stroke: 'none' });
    const petal = svg('use', { href: '#ht-falling' });
    const waves = [0, 1].map(() =>
      svg('ellipse', { cx: conf.land, cy: conf.y, fill: 'none', stroke: 'var(--gold)' }),
    );
    group.append(glow, flight, ...waves, petal);
    const l = flight.getTotalLength(),
      c = comet.getTotalLength();
    function draw(t) {
      const progress = ease(clamp((t - 0.17) / 0.5)),
        sweep = 1 - Math.pow(1 - clamp(t / 0.37), 2),
        contact = clamp((t - 0.67) / 0.33);
      strokes.style.opacity = 0.05 + 0.95 * ease(clamp((t - 0.025) / 0.3));
      ornaments.style.opacity = ease(clamp((t - 0.075) / 0.32));
      pool.style.opacity = ease(clamp(contact * 1.25));
      glow.style.opacity = Math.sin(Math.PI * clamp(t / 0.37));
      if (t < 0.37) {
        const head = comet.getPointAtLength(c * sweep);
        const trail = Math.min(c * sweep, c * 0.27);
        comet.setAttribute('stroke-dasharray', trail + ' ' + (c + 2));
        comet.setAttribute('stroke-dashoffset', trail - c * sweep);
        beam.setAttribute(
          'transform',
          'translate(' + head.x + ' ' + head.y + ') scale(' + (1.2 - 0.57 * sweep) + ')',
        );
      }
      const p = progress < 1 ? flight.getPointAtLength(l * progress) : { x: conf.land, y: conf.y };
      const sway = Math.sin(progress * Math.PI * 3.1) * Math.sin(progress * Math.PI);
      const tip = conf.angle - 155 * (1 - progress) + sway * 66;
      const lean = 0.95 - 0.62 * Math.pow(Math.sin(progress * Math.PI * 2), 2) + 0.05 * progress;
      petal.style.opacity = clamp((t - 0.17) / 0.05);
      const bob = contact ? Math.sin(contact * Math.PI * 2) * 1.4 * (1 - contact) : 0;
      petal.setAttribute(
        'transform',
        'translate(' +
          p.x +
          ' ' +
          (p.y + bob) +
          ') rotate(' +
          (tip + 7 * bob) +
          ') scale(' +
          conf.sx * lean +
          ' ' +
          (conf.sy + 0.28 * (1 - progress)) +
          ')',
      );
      waves.forEach((w, i) => {
        const q = clamp((contact - 0.19 * i) / (1 - 0.19 * i)),
          radius = (1 - (1 - q) * (1 - q)) * conf.ring * (1 - i * 0.29);
        w.setAttribute('rx', radius);
        w.setAttribute('ry', radius * 0.158);
        w.style.opacity = (1 - q) * Math.min(q * 13, 1);
        w.setAttribute('stroke-width', 2.55 - 1.6 * q);
      });
    }
    draw(1);
    return draw;
  }
  function animateTitle(play) {
    if (!drawTitle && active()) drawTitle = prepareTitle(one('#ht-dew'));
    if (!drawTitle) return;
    cancelAnimationFrame(anim);
    function finish() {
      anim = 0;
      drawTitle(1);
      replay.querySelector('use').setAttribute('href', '#vw-repeat');
      replay.setAttribute('aria-label', local('重播题字动效', 'Replay title animation'));
    }
    if (!play || media.matches) {
      finish();
      return;
    }
    replay.querySelector('use').setAttribute('href', '#vw-pause');
    replay.setAttribute('aria-label', local('显示完整题字', 'Finish title animation'));
    const start = performance.now();
    function tick(now) {
      const t = clamp((now - start) / 2800);
      if (t === 1) {
        finish();
        return;
      }
      drawTitle(t);
      anim = requestAnimationFrame(tick);
    }
    tick(start);
  }
  const mark = one('.vw-mark');
  // Wide posters can put the lettering below the fold. Wait for the visitor.
  const entrance = new IntersectionObserver(([entry]) => {
    if (!active() || seen || entry.intersectionRatio < 0.55) return;
    seen = true;
    entrance.disconnect();
    animateTitle(true);
  }, {threshold: 0.55});
  replay.onclick = () => {
    seen = true;
    entrance.disconnect();
    if (!anim) mark.scrollIntoView({block: 'nearest', behavior: 'instant'});
    animateTitle(!anim);
  };
  function showTitle() {
    replay.hidden = media.matches;
    if (media.matches || !active()) {
      entrance.disconnect();
      if (media.matches && active()) seen = true;
      animateTitle(false);
    } else if (!seen) {
      if (!drawTitle) drawTitle = prepareTitle(one('#ht-dew'));
      drawTitle(0);
      entrance.observe(mark);
    }
  }

  // The five matched frames sit on top of each other. Keep the lower
  // layer opaque so the light never dips between two consecutive frames.
  const lakeImages = all('.vw-scape img');
  const range = one('.vw-rail input');
  const language = document.querySelector('.lang');
  const initial = new URLSearchParams(location.search).get('light');
  const themeTime = () => (root.dataset.mode === 'night' ? 400 : 0);
  let manual = initial !== null && /^\d{1,3}$/.test(initial) && Number(initial) <= 400;
  let time = manual ? Number(initial) : themeTime();
  let lakeAnim = 0,
    lakePos = time;
  const hourButtons = all('.vw-hours button'),
    timeTitle = one('.vw-time b'),
    timeReadout = one('.vw-time span'),
    pin = one('.vw-line b');
  function light(x) {
    lakePos = x;
    range.value = Math.round(x);
    pin.style.left = x / 4 + '%';
    const low = Math.floor(x / 100),
      high = Math.min(4, low + 1),
      t = x / 100 - low,
      i = Math.round(x / 100);
    lakeImages.forEach((im, k) => {
      im.style.opacity = k === low ? 1 : k === high ? t : 0;
    });
    const exact = x % 100 === 0;
    const label = hourButtons[i].textContent;
    if (timeTitle.textContent !== label) timeTitle.textContent = label;
    const output = exact ? hourButtons[i].dataset.time : local('渐变中', 'Blending');
    if (timeReadout.textContent !== output) timeReadout.textContent = output;
    range.setAttribute(
      'aria-valuetext',
      exact ? label : hourButtons[low].textContent + ' → ' + hourButtons[high].textContent,
    );
    hourButtons.forEach((button, k) => button.setAttribute('aria-pressed', k === i));
  }
  function shiftTime(x, animate) {
    cancelAnimationFrame(lakeAnim);
    const a = lakePos,
      ms = 480 * Math.sqrt(Math.abs(a - x) / 100);
    if (!animate || media.matches || ms < 15) {
      light(x);
      return;
    }
    const start = performance.now();
    function tick(now) {
      const p = clamp((now - start) / ms);
      light(p === 1 ? x : a + (x - a) * ease(p));
      if (p < 1) lakeAnim = requestAnimationFrame(tick);
    }
    lakeAnim = requestAnimationFrame(tick);
  }
  function linkLight() {
    if (!active() || !manual) return;
    const url = new URL(language.href);
    url.searchParams.set('light', time);
    language.href = url;
  }
  function setTime(value, smooth) {
    manual = true;
    time = value;
    shiftTime(time, smooth);
    linkLight();
  }
  hourButtons.forEach((button, i) => (button.onclick = () => setTime(i * 100, true)));
  range.oninput = () => setTime(range.valueAsNumber, false);
  range.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    setTime(
      Math.min(
        4,
        Math.max(
          0,
          ['ArrowLeft', 'ArrowDown'].includes(e.key) ? Math.ceil(time / 100) - 1 : Math.floor(time / 100) + 1,
        ),
      ) * 100,
      true,
    );
  };
  new MutationObserver(() => {
    if (!manual && time !== themeTime()) {
      time = themeTime();
      shiftTime(time, active());
    }
  }).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  media.addEventListener('change', () => {
    showTitle();
    if (media.matches) shiftTime(time, false);
  });
  document.addEventListener('works-section', () => {
    showTitle();
    linkLight();
  });
  light(time);
  linkLight();
  showTitle();
})();
