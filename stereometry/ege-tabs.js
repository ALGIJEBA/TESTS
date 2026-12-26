import { createShortLab } from './ege-short.js';

const shortButton = document.getElementById('part-one-link');
const extendedButton = document.getElementById('part-two-link');
const shortPart = document.getElementById('short-part');
const extendedPart = document.getElementById('extended-part');
let shortLab;

function showPart() {
  const isExtended = /^#(?:part-2|task-(?:10|[1-9]))$/.test(location.hash);
  shortPart.hidden = isExtended;
  extendedPart.hidden = !isExtended;
  document.getElementById('short-progress').hidden = isExtended;
  document.getElementById('progress').hidden = !isExtended;
  for (const [tab, active] of [[shortButton, !isExtended], [extendedButton, isExtended]]) {
    if (active) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  if (!isExtended) {
    shortLab ??= createShortLab();
    shortLab.openFromHash();
  }
}

window.addEventListener('hashchange', showPart);
showPart();
