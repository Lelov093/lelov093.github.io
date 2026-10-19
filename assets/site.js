(() => {
  const progress = document.getElementById('read-progress');
  const sectionLinks = [...document.querySelectorAll('[data-section-link]')];
  const sections = [...new Set(sectionLinks
    .map(link => document.getElementById(link.dataset.sectionLink))
    .filter(Boolean))].sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    );
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scheduled = false;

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
      history.pushState(null, '', hash);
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
  updateReadingState();
})();
