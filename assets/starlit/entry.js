// Seasonal switch shared by both homepages.
const christmasExperienceEnabled = true;
const entry = document.querySelector('.starlit-entry');

if (christmasExperienceEnabled && entry && typeof HTMLDialogElement !== 'undefined') {
  entry.hidden = false;
}
