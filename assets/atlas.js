(() => {
  const root = document.documentElement;
  const zh = root.lang.startsWith('zh');
  const language = document.querySelector('.lang');
  const themes = document.querySelectorAll('.theme');
  const icon = (button, name) => button.querySelector('use').setAttribute('href', '/assets/atlas-icons.svg#' + name);

  function setTheme(night) {
    root.dataset.mode = night ? 'night' : 'day';
    document.querySelector('meta[name="theme-color"]').content = night ? '#0d1a29' : '#fefdf9';
    themes.forEach(button => {
      button.setAttribute('aria-label', night
        ? (zh ? '切换至晴空主题' : 'Use light theme')
        : (zh ? '切换至星夜主题' : 'Use dark theme'));
      icon(button, night ? 'sun' : 'moon');
      button.hidden = false;
    });
  }

  setTheme(root.dataset.mode === 'night');
  function toggleTheme() {
    setTheme(root.dataset.mode !== 'night');
    try { localStorage.setItem('lelov-theme', root.dataset.mode); } catch {}
  }
  themes.forEach(button => button.addEventListener('click', toggleTheme));

  // Static GitHub links remain usable if scripts are unavailable.
  const social = window.lelovSocial;
  const github = document.querySelector('.mast .git-top');
  if (github && social) {
    for (const link of document.querySelectorAll('[data-profile]')) {
      const href = social.platforms[link.dataset.profile]?.profile;
      if (href) link.href = href;
    }
    const profiles = document.createElement('div');
    profiles.className = 'profiles';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.textContent = zh ? '个人平台' : 'Profiles';
    trigger.setAttribute('aria-controls', 'profile-links');
    const links = document.createElement('div');
    links.id = 'profile-links';
    github.replaceWith(profiles);
    profiles.append(trigger, links);
    for (const [key, platform] of Object.entries(social.platforms)) {
      if (!platform.profile) continue;
      const item = github.cloneNode(false);
      item.removeAttribute('aria-label');
      item.dataset.profile = key;
      item.href = platform.profile;
      item.append(zh ? platform.zh : platform.en, github.querySelector('svg').cloneNode(true));
      links.append(item);
    }
    function expand(open) {
      links.hidden = !open;
      trigger.setAttribute('aria-expanded', open);
    }
    expand(false);
    trigger.onclick = () => expand(links.hidden);
    profiles.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !links.hidden) {
        expand(false);
        trigger.focus({preventScroll: true});
      }
    });
    profiles.addEventListener('focusout', event => {
      if (!profiles.contains(event.relatedTarget)) expand(false);
    });
    document.addEventListener('click', event => {
      if (!profiles.contains(event.target)) expand(false);
    });
  }
  addEventListener('pageshow', event => {
    if (event.persisted) {
      try { setTheme(localStorage.getItem('lelov-theme') === 'night'); } catch {}
    }
  });

  const showcase = document.querySelector('.showcase');
  const categories = [...document.querySelectorAll('[data-cat]')];
  const works = [...document.querySelectorAll('button[data-work]')];
  const features = [...document.querySelectorAll('[data-feature]')];
  const views = [...document.querySelectorAll('[data-view]')];
  const screens = document.querySelector('.screens');
  const legacy = { 'silent-stars': 'silastra', 'gameagent-title': 'gameagent-rl', 'emotion-title': 'emotionvector' };

  function selectWork(key) {
    const slug = legacy[key] || key.replace(/-title$/, '');
    const active = works.find(button => button.dataset.work === slug)
      || works.find(button => button.parentElement.dataset.group === slug)
      || works[0];
    const group = active.parentElement;
    const work = active.dataset.work;
    showcase.dataset.subject = work;
    categories.forEach(button => button.setAttribute('aria-pressed', button.dataset.cat === group.dataset.group));
    works.forEach(button => {
      button.setAttribute('aria-pressed', button === active);
      button.parentElement.hidden = button.parentElement !== group;
    });
    document.querySelectorAll('[data-entry]').forEach(node => node.hidden = node.dataset.entry !== work);
    document.querySelectorAll('[data-facts]').forEach(node => node.hidden = node.dataset.facts !== work);
  }

  function restoreLocation() {
    const key = location.hash.slice(1);
    const section = document.getElementById(key);
    if (!root.dataset.gallery) language.hash = location.hash;
    if (showcase) {
      if (key === 'visual-creation') {
        location.replace('aigc/');
        return;
      }
      selectWork(key);
    } else if (section) {
      // A published chapter can be inside a different feature and a closed disclosure.
      const panel = section.closest('.function-body');
      if (panel?.hidden) {
        const active = features.find(button => button.getAttribute('aria-controls') === panel.id);
        if (active) selectPanel(features, active);
      }
      const note = section.closest('details');
      if (note) note.open = true;
      if (panel || note) section.scrollIntoView({ block: 'start' });
    }
  }

  for (const button of [...categories, ...works]) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      const id = button.dataset.work || button.dataset.cat;
      history.pushState(null, '', '#' + id);
      restoreLocation();
    });
  }
  addEventListener('hashchange', restoreLocation);

  function zoomImage(button, zoom) {
    button.closest('.function-body').classList.toggle('zoomed', zoom);
    button.setAttribute('aria-expanded', zoom);
    button.setAttribute('aria-label', zoom
      ? (zh ? '收起图片' : 'Collapse image')
      : (zh ? '放大图片' : 'Enlarge image'));
    icon(button, zoom ? 'minimize' : 'expand');
  }
  function selectPanel(buttons, active) {
    for (const button of buttons) {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      button.setAttribute('aria-pressed', button === active);
      panel.hidden = button !== active;
      const enlarged = panel.querySelector('[aria-expanded="true"]');
      if (enlarged) zoomImage(enlarged, false);
    }
  }
  for (const buttons of [features, views]) {
    if (!buttons.length) continue;
    selectPanel(buttons, buttons[0]);
    buttons.forEach(button => button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      const keepZoom = buttons === features && screens?.querySelector('.zoomed');
      selectPanel(buttons, button);
      if (buttons === features) {
        if (keepZoom) zoomImage(screens.querySelector('.function-body:not([hidden]) .inspect'), true);
        const hash = '#' + button.getAttribute('aria-controls');
        history.replaceState(null, '', hash);
        language.hash = hash;
      }
    }));
  }
  document.querySelectorAll('.inspect').forEach(button => {
    button.addEventListener('click', () => zoomImage(button, button.getAttribute('aria-expanded') !== 'true'));
  });
  restoreLocation();
})();
