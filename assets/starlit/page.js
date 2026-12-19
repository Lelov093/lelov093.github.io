import { openExperience } from './experience.js';

const home = document.querySelector('.sl-loading a').href;

function returnHome() {
  // Reuse the home entry when possible. A shared link may have no site history.
  const nav = window.navigation;
  const previous = nav?.currentEntry
    ? nav.entries()[nav.currentEntry.index - 1]?.url
    : history.length > 1 && document.referrer;
  if (previous && previous.split(/[?#]/)[0] === home) {
    history.back();
  } else {
    location.replace(home);
  }
}

openExperience(returnHome);
window.addEventListener('pageshow', event => {
  if (event.persisted) openExperience(returnHome);
});
