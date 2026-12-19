(() => {
  const root = document.documentElement;
  const novel = document.querySelector('.silastra');
  const zh = root.lang.startsWith('zh');
  const find = selector => novel.querySelector(selector);
  const all = selector => [...novel.querySelectorAll(selector)];
  const controls = action => all('[data-do="' + action + '"]');
  const language = document.querySelector('.lang');
  const index = find('.index');
  const mini = find('.mini');
  const topNav = new URLSearchParams(location.search).get('nav') === 'a';
  const sections = all('.stage > [id]');
  const aliases = new Map([['cast', 'characters'], ['film', 'media']]);
  const binding = find('#binding');
  const cards = find('#cards');
  const collectors = all('.collector');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active, character, flipped, topic, edition, view;
  let openDialog = null;

  // Keep the fallback anchor links usable without JS. Enhanced navigation starts
  // at the masthead instead of scrolling the current section over the index.
  const pages = new Map(sections.map(panel => [panel.id, panel]));
  for (const [key, panel] of pages) panel.id = 'panel-' + key;
  const home = new URL(location.pathname, location.origin);
  if (topNav) home.searchParams.set('nav', 'a');
  mini.href = home.href;
  const links = [mini, ...all('.toc a')];
  for (const link of links) link.setAttribute('aria-controls', 'panel-' + (link.hash.slice(1) || 'home'));

  function select(action, value) {
    controls(action).forEach(button => {
      const chosen = button.value === String(value);
      button.setAttribute('aria-pressed', chosen);
      const id = button.getAttribute('aria-controls');
      if (id) document.getElementById(id).hidden = !chosen;
    });
  }

  function setTopic(value) {
    topic = value;
    const button = controls('topic')[value];
    find('.lore h3').textContent = button.textContent.trim();
    select('topic', value);
  }

  function flip(value) {
    flipped = value;
    const card = collectors[character];
    const deck = card.querySelector('.deck');
    deck.classList.toggle('back', value);
    deck.setAttribute('aria-pressed', value);
    card.querySelector('.front').setAttribute('aria-hidden', value);
    card.querySelector('.reverse').setAttribute('aria-hidden', !value);
    card.querySelector('.tools [data-do="flip"]').textContent =
      value ? (zh ? '翻至正面' : 'Show front') : (zh ? '翻至背面' : 'Show back');
  }

  function setCharacter(value) {
    character = value;
    select('who', character);
    find('.heroine').classList.toggle('rose', character === 1);
    collectors.forEach((card, i) => card.hidden = i !== character);
    flip(false);
    if (cards.open) collectors[character].querySelector('.deck').focus({ preventScroll: true });
  }

  const enlarged = find('.library > .bound').cloneNode(true);
  enlarged.removeAttribute('aria-controls');
  enlarged.removeAttribute('aria-haspopup');
  enlarged.removeAttribute('aria-expanded');
  enlarged.dataset.do = 'zoom';
  find('.book-stage').append(enlarged);
  function setEdition(ivory) {
    edition = ivory;
    select('edition', ivory ? 1 : 0);
    all('.book').forEach(book => {
      book.classList.toggle('ivory', ivory);
      book.querySelector('.cover use').setAttribute('href', '/assets/silastra.svg#' + (ivory ? 'ivory' : 'indigo'));
    });
  }
  function setZoom(large) {
    enlarged.classList.toggle('large', large);
    const label = large ? (zh ? '还原' : 'Reset size') : (zh ? '放大' : 'Zoom in');
    find('.viewer [data-do="zoom"]').textContent = label;
    enlarged.setAttribute('aria-label', label);
    binding.scrollTop = 0;
  }
  function setView(value) {
    view = value;
    select('view', view);
    const book = enlarged.querySelector('.book');
    book.classList.toggle('flat', view === 'flat');
    book.classList.toggle('spinal', view === 'spinal');
  }
  const themeEdition = () => root.dataset.mode === 'day';
  new MutationObserver(() => setEdition(themeEdition())).observe(root, { attributes: true, attributeFilter: ['data-mode'] });

  // Carry only public presentation choices across the language link, once.
  const transfer = 'silastra-language';
  let previous;
  try {
    const saved = JSON.parse(sessionStorage.getItem(transfer));
    sessionStorage.removeItem(transfer);
    if (saved?.to === location.href && Date.now() - saved.time < 30000) previous = saved;
  } catch {}
  setTopic([0, 1, 2, 3].includes(previous?.topic) ? previous.topic : 0);
  setCharacter(previous?.character === 1 ? 1 : 0);
  setEdition(previous?.edition ?? themeEdition());
  setView(['spinal', 'flat'].includes(previous?.view) ? previous.view : 'solid');
  language.addEventListener('click', () => {
    try {
      sessionStorage.setItem(transfer, JSON.stringify({ to: language.href, time: Date.now(), character, topic, edition, view }));
    } catch {}
  });

  function displayDialog(next) {
    if (next === openDialog) return;
    if (openDialog) {
      const restore = openDialog === cards;
      openDialog.close();
      if (restore) controls('card')[character].focus({ preventScroll: true });
    }
    openDialog = next;
    controls('inspect').forEach(button => button.setAttribute('aria-expanded', next === binding));
    if (!next) return;
    if (next === binding) setZoom(false);
    else flip(false);
    next.showModal();
    next.scrollTop = 0;
  }

  // A single same-address history entry lets Back dismiss the viewer. Flipping,
  // zooming or changing selections never adds more entries.
  function open(dialog) {
    history.pushState({ silastraViewer: dialog.id }, '');
    displayDialog(dialog);
  }
  function close() {
    if (!openDialog) return;
    if (history.state?.silastraViewer === openDialog.id) history.back();
    else displayDialog(null);
  }
  for (const dialog of [binding, cards]) {
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('click', event => {
      if (event.target.matches('dialog,.collector,.book-stage')) close();
    });
  }

  function route() {
    const hash = location.hash.slice(1);
    const key = aliases.get(hash) || (pages.has(hash) ? hash : 'home');
    if (aliases.has(hash)) history.replaceState(null, '', '#' + key);
    const url = new URL(language.href);
    url.search = home.search;
    url.hash = key === 'home' ? '' : key;
    language.href = url.href;
    if (key !== active) {
      displayDialog(null);
      novel.dataset.entrance = key === 'home' && !topNav ? 'floating' : 'top';
      for (const [name, panel] of pages) panel.hidden = key !== name;
      links.forEach(link => {
        if ((link.hash.slice(1) || 'home') === key) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      if (active) window.scrollTo({top: 0, behavior: 'instant'});
      active = key;
    }
    const id = history.state?.silastraViewer;
    displayDialog(key === 'about' && id === 'binding' ? binding :
      key === 'characters' && id === 'cards' ? cards : null);
  }
  index.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button) return;
    event.preventDefault();
    if ((link.hash.slice(1) || 'home') === active) return;
    history.pushState(null, '', link.href);
    route();
  });
  // Do not replace the current section hash when skipping the masthead.
  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    novel.focus({ preventScroll: true });
    novel.scrollIntoView({ block: 'start' });
  });
  find('[data-scroll-top]').addEventListener('click', event => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
    index.querySelector('[aria-current]').focus({ preventScroll: true });
  });
  addEventListener('popstate', route);
  addEventListener('hashchange', route);
  addEventListener('pageshow', route);
  route();

  novel.addEventListener('click', event => {
    const button = event.target.closest('button[data-do]');
    if (!button) return;
    switch (button.dataset.do) {
      case 'inspect': open(binding); break;
      case 'card': open(cards); break;
      case 'close': close(); break;
      case 'zoom': setZoom(!enlarged.classList.contains('large')); break;
      case 'view': setView(button.value); break;
      case 'edition': setEdition(button.value === '1'); break;
      case 'topic': setTopic(Number(button.value)); break;
      case 'who': setCharacter(Number(button.value)); break;
      case 'toggleWho': setCharacter(1 - character); break;
      case 'flip': flip(!flipped); break;
    }
  });

  const cast = find('.cast');
  cast.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    setCharacter(1 - character);
    if (!cards.open) controls('who')[character].focus();
  });
  let touch;
  cast.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  cast.addEventListener('touchend', event => {
    if (!touch) return;
    const end = event.changedTouches[0];
    if (Math.abs(touch.clientX - end.clientX) > 70 && Math.abs(touch.clientY - end.clientY) < 42) {
      setCharacter(1 - character);
    }
    touch = null;
  }, { passive: true });
  for (const deck of cast.querySelectorAll('.deck')) {
    deck.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reduced.matches) return;
      const rect = deck.getBoundingClientRect();
      deck.style.setProperty('--pitch', (0.5 - (event.clientY - rect.top) / rect.height) * 9 + 'deg');
      deck.style.setProperty('--yaw', ((event.clientX - rect.left) / rect.width - 0.5) * 10 + 'deg');
    });
    deck.addEventListener('pointerleave', () => {
      deck.style.removeProperty('--pitch');
      deck.style.removeProperty('--yaw');
    });
  }

})();
