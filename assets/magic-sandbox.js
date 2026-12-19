(() => {
  const page = document.querySelector('.winter');
  const zh = document.documentElement.lang.startsWith('zh');
  const chapters = [...page.querySelectorAll('.chapters a')];
  function markChapter() {
    const current = chapters.find(link => link.hash === location.hash) || chapters[0];
    chapters.forEach(link => {
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  markChapter();
  addEventListener('hashchange', markChapter);

  const tools = page.querySelectorAll('[data-tool]');
  function selectTool(active) {
    tools.forEach(button => {
      button.setAttribute('aria-pressed', button === active);
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== active;
    });
  }
  tools.forEach(button => button.addEventListener('click', () => selectTool(button)));
  selectTool(tools[0]);

  const compare = page.querySelector('.compare');
  const range = compare.querySelector('input');
  const presets = page.querySelectorAll('[data-at]');
  function updateSplit() {
    const position = range.valueAsNumber;
    compare.style.setProperty('--at', position + '%');
    range.setAttribute('aria-valuetext', zh ? '冰封状态占 ' + position + '%' : position + '% frozen');
    const margin = Math.min(45, 12500 / compare.clientWidth);
    compare.querySelector('.before').hidden = position < margin;
    compare.querySelector('.after').hidden = position > 100 - margin;
    presets.forEach(button => {
      const selected = position === 0 || position === 100 ? position : 50;
      button.setAttribute('aria-pressed', Number(button.dataset.at) === selected);
    });
    page.querySelector('#wt-expand').dataset.shot = position < 50 ? '6' : '5';
  }
  presets.forEach(button => button.addEventListener('click', () => {
    range.value = button.dataset.at;
    updateSplit();
  }));
  range.addEventListener('input', updateSplit);
  new ResizeObserver(updateSplit).observe(compare);
  updateSplit();

  const dialog = page.querySelector('dialog');
  const thumbs = [...dialog.querySelectorAll('.thumbs button')];
  const stage = dialog.querySelector('.vstage');
  const photo = stage.querySelector('img');
  const pointers = new Map();
  let index = 0, scale = 1, x = 0, y = 0;

  // Constrain the enlarged image to the viewport, including after a resize.
  function transform() {
    const dx = stage.clientWidth * (scale - 1) / 2;
    const dy = stage.clientHeight * (scale - 1) / 2;
    x = Math.max(-dx, Math.min(x, dx));
    y = Math.max(-dy, Math.min(y, dy));
    photo.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
    stage.classList.toggle('zoomed', scale > 1);
    dialog.querySelector('.scale').textContent = Math.round(scale * 100) + '%';
    dialog.querySelector('[data-zoom="-1"]').disabled = scale === 1;
    dialog.querySelector('[data-zoom="1"]').disabled = scale === 4;
  }
  function zoom(value, point = null) {
    const next = Math.max(1, Math.min(4, value));
    const rect = stage.getBoundingClientRect();
    const px = point ? point.clientX - rect.left - rect.width / 2 : 0;
    const py = point ? point.clientY - rect.top - rect.height / 2 : 0;
    x = px - (px - x) * next / scale;
    y = py - (py - y) * next / scale;
    scale = next;
    transform();
  }
  function showShot(value) {
    index = (value + thumbs.length) % thumbs.length;
    const thumb = thumbs[index];
    photo.src = thumb.querySelector('img').src;
    photo.alt = thumb.getAttribute('aria-label');
    dialog.querySelector('.label').textContent = photo.alt;
    dialog.querySelector('.index').textContent = (index + 1) + ' / ' + thumbs.length;
    dialog.querySelector('.build').textContent = index === 3
      ? (zh ? '早期营地 · 开发版实机' : 'Earlier camp build')
      : (zh ? '开发版实机' : 'Development build');
    thumbs.forEach(button => button.setAttribute('aria-pressed', button === thumb));
    zoom(1);
  }
  page.querySelectorAll('[data-shot]').forEach(button => {
    const image = button.querySelector('img');
    if (image) button.setAttribute('aria-label', (zh ? '放大查看' : 'Enlarge ') + image.alt);
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => {
      dialog.showModal();
      showShot(Number(button.dataset.shot));
    });
  });
  thumbs.forEach((button, i) => button.addEventListener('click', () => showShot(i)));
  dialog.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => showShot(index + Number(button.dataset.step)));
  });
  dialog.querySelectorAll('[data-zoom]').forEach(button => {
    button.addEventListener('click', () => zoom(scale + Number(button.dataset.zoom) / 2));
  });
  dialog.querySelector('.fit').addEventListener('click', () => zoom(1));
  dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => pointers.clear());
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showShot(index - 1);
    else if (event.key === 'ArrowRight') showShot(index + 1);
    else if (event.key === '+' || event.key === '=') zoom(scale + .5);
    else if (event.key === '-') zoom(scale - .5);
    else return;
    event.preventDefault();
  });
  new ResizeObserver(transform).observe(stage);
  stage.addEventListener('dblclick', event => zoom(scale === 1 ? 2 : 1, event));
  stage.addEventListener('wheel', event => {
    event.preventDefault();
    zoom(scale * (event.deltaY < 0 ? 1.15 : 1 / 1.15), event);
  }, { passive: false });

  // A single pointer swipes at 1× and pans when zoomed. A pinch never changes slides.
  let swipeStart = null;
  function distance() {
    const [a, b] = pointers.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
  stage.addEventListener('pointerdown', event => {
    stage.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, event);
    swipeStart = pointers.size === 1 && scale === 1 ? event : null;
  });
  stage.addEventListener('pointermove', event => {
    const prev = pointers.get(event.pointerId);
    if (!prev) return;
    const span = pointers.size === 2 ? distance() : 0;
    pointers.set(event.pointerId, event);
    if (span) {
      const [a, b] = pointers.values();
      zoom(scale * distance() / span, {
        clientX: (a.clientX + b.clientX) / 2,
        clientY: (a.clientY + b.clientY) / 2
      });
    } else if (scale > 1) {
      x += event.clientX - prev.clientX;
      y += event.clientY - prev.clientY;
      transform();
    }
  });
  stage.addEventListener('pointerup', event => {
    if (swipeStart && scale === 1) {
      const dx = event.clientX - swipeStart.clientX;
      if (Math.abs(dx) > Math.max(45, Math.abs(event.clientY - swipeStart.clientY))) {
        showShot(index + (dx < 0 ? 1 : -1));
      }
    }
  });
  stage.addEventListener('lostpointercapture', event => {
    pointers.delete(event.pointerId);
    swipeStart = null;
  });
})();
