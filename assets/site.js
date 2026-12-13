(() => {
  const progress = document.getElementById('read-progress');
  const sectionLinks = [...document.querySelectorAll('[data-section-link]')];
  const sections = [...new Set(sectionLinks
    .map(link => document.getElementById(link.dataset.sectionLink))
    .filter(Boolean))].sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    );
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const languages = document.querySelectorAll('.project-detail .languages a, .works-page .languages a');
  let scheduled = false;

  function syncLanguageLinks() {
    const target = document.getElementById(location.hash.slice(1));
    const hash = target?.closest('main') && target.id !== 'main-content' ? location.hash : '';
    for (const link of languages) link.hash = hash;
  }

  if (languages.length) {
    syncLanguageLinks();
    addEventListener('hashchange', syncLanguageLinks);
  }

  const directory = document.querySelector('.project-detail #page-directory');
  if (directory) {
    const label = document.documentElement.lang.startsWith('zh') ? '↑ 返回目录' : '↑ Back to contents';
    for (const section of sections) {
      if (!section.matches('section')) continue;
      const back = document.createElement('a');
      back.className = 'directory-return';
      back.href = '#page-directory';
      back.textContent = label;
      (section.querySelector(':scope > .case-body') || section).append(back);
    }
  }

  function updateReadingState() {
    const length = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.width = `${length > 0 ? Math.min(100, scrollY / length * 100) : 0}%`;
    const atEnd = length > 0 && scrollY >= length - 2;
    const current = atEnd ? sections.at(-1) :
      [...sections].reverse().find(section => section.getBoundingClientRect().top < innerHeight * .3) || sections[0];
    for (const link of sectionLinks) {
      const target = document.getElementById(link.dataset.sectionLink);
      const active = Boolean(current && target && (target === current || target.contains(current)));
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    scheduled = false;
  }

  for (const link of document.querySelectorAll('a[href^="#"]')) {
    link.addEventListener('click', event => {
      const hash = link.getAttribute('href');
      const target = document.getElementById(hash.slice(1));
      if (!target || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== hash) history.pushState(null, '', hash);
      if (languages.length) syncLanguageLinks();
      target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
      target.focus({ preventScroll: true });
    });
  }

  addEventListener('scroll', () => {
    if (!scheduled) {
      requestAnimationFrame(updateReadingState);
      scheduled = true;
    }
  }, { passive: true });
  addEventListener('resize', updateReadingState);
  requestAnimationFrame(updateReadingState);
})();
