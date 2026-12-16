// The journey: a clock dial that points at one year, its story in large type,
// and the six years on a rail underneath. Tall screens list every year instead.
import { YEARS } from './layout3.js';
import { embers } from '../fx.js?v=1';

// hand angles across the upper half of the dial, in degrees from 12 o'clock
const SWEEP = 68;
const angle = (i) => -SWEEP + (2 * SWEEP * i) / (YEARS.length - 1);
const at = (deg, r) => {
  const a = (deg - 90) * Math.PI / 180;
  return `${(500 + r * Math.cos(a)).toFixed(1)} ${(500 + r * Math.sin(a)).toFixed(1)}`;
};

function dialSVG() {
  let ticks = '';
  for (let d = -88; d <= 88; d += 4) {
    if (!YEARS.some((_, i) => Math.abs(angle(i) - d) < 3)) ticks += `<path d="M${at(d, 464)}L${at(d, 480)}"/>`;
  }
  YEARS.forEach((_, i) => { ticks += `<path class="is-major" d="M${at(angle(i), 448)}L${at(angle(i), 480)}"/>`; });
  return `<svg viewBox="0 0 1000 520" aria-hidden="true">
    <defs><linearGradient id="beam" gradientUnits="userSpaceOnUse" x1="370" y1="60" x2="500" y2="40">
      <stop offset="0" stop-color="#de1b1c" stop-opacity="0"/><stop offset="1" stop-color="#ff2a2b" stop-opacity=".38"/>
    </linearGradient></defs>
    <circle class="dial__ring" cx="500" cy="500" r="405"/>
    <circle class="dial__ring dial__ring--in" cx="500" cy="500" r="375"/>
    <path class="dial__arc" d="M${at(-90, 488)}A488 488 0 0 1 ${at(90, 488)}"/>
    <path class="dial__lit" pathLength="180" d="M${at(-90, 488)}A488 488 0 0 1 ${at(90, 488)}"/>
    <g class="dial__ticks">${ticks}</g>
    <g class="dial__hand"><path class="dial__beam" fill="url(#beam)" d="M${at(-18, 440)}A440 440 0 0 1 ${at(0, 440)}L${at(0, 320)}A320 320 0 0 0 ${at(-18, 320)}Z"/><path class="dial__needle" d="M500 190V70"/><circle class="dial__pulse" cx="500" cy="62" r="9"/><circle cx="500" cy="62" r="9"/></g>
  </svg>`;
}

export function initChrono() {
  const section = document.getElementById('chrono');
  const dial = document.getElementById('chronoDial');
  const story = document.getElementById('chronoStory');
  const deck = document.getElementById('chronoDeck');
  let active = -1;

  dial.innerHTML = dialSVG();
  const hand = dial.querySelector('.dial__hand');
  const lit = dial.querySelector('.dial__lit');
  let touring = 0;

  const cards = YEARS.map((y, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'year';
    b.innerHTML = `<b>${y.year}</b><em>${y.key}</em>${y.lines.map((l) => `<span>${l}</span>`).join('')}`;
    b.addEventListener('click', () => select(i));
    b.addEventListener('focus', () => select(i));
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') select(i); });
    deck.appendChild(b);
    return b;
  });

  function select(i) {
    if (i === active) return;
    active = i;
    const y = YEARS[i];
    hand.style.transform = `rotate(${angle(i)}deg)`;
    lit.style.strokeDasharray = `${90 + angle(i)} 360`;
    deck.style.setProperty('--fill', i / (YEARS.length - 1));
    story.innerHTML = `<b data-year="${y.year}">${y.year}</b><em>${y.key}</em><ul>${y.lines.map((l, n) => `<li style="--n:${n}">${l}</li>`).join('')}</ul>`;
    cards.forEach((c, n) => {
      c.classList.toggle('is-active', n === i);
      c.classList.toggle('is-past', n < i);
      c.setAttribute('aria-pressed', n === i);
    });
  }

  const stop = () => clearInterval(touring);
  ['pointerdown', 'pointerover', 'focusin', 'keydown'].forEach((t) => deck.addEventListener(t, stop));

  deck.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    cards[Math.max(0, Math.min(cards.length - 1, active + step))].focus();
  });

  // start at the beginning, then tour the years once the section is on screen
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  select(still ? YEARS.length - 1 : 0);
  if (still) return;
  const fire = embers(document.getElementById('chronoEmbers'));
  let toured = false;
  new IntersectionObserver(([e]) => {
    fire(e.isIntersecting);
    if (toured || e.intersectionRatio < 0.45) return;
    toured = true;
    touring = setInterval(() => {
      select(active + 1);
      if (active === YEARS.length - 1) stop();
    }, 900);
  }, { threshold: [0, 0.45] }).observe(section);
}
