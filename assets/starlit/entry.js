// Seasonal switch shared by both homepages.
const christmasExperienceEnabled = true;
const entry = document.querySelector('.starlit-entry');

if (christmasExperienceEnabled && entry && typeof HTMLDialogElement !== 'undefined') {
  entry.hidden = false;
  let loading = false;
  let stylesheet;
  entry.addEventListener('click', async () => {
    if (loading) return;
    loading = true;
    entry.setAttribute('aria-busy', 'true');
    try {
      stylesheet ??= new Promise((resolve, reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = new URL('./scene.css', import.meta.url);
        link.onload = resolve;
        link.onerror = () => { link.remove(); stylesheet = null; reject(new Error('starlit CSS')); };
        document.head.append(link);
      });
      const [scene] = await Promise.all([import('./experience.js'), stylesheet]);
      scene.openExperience(entry);
    } catch (error) {
      console.error(error);
      entry.textContent = document.documentElement.lang.startsWith('zh')
        ? '星光礼物加载失败，点击重试' : 'Gift could not load. Try again';
    } finally {
      loading = false;
      entry.removeAttribute('aria-busy');
    }
  });
}
