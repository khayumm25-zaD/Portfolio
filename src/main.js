// Rebuilt, simplified entry point. The original WebGL version is kept in
// main.original.js; it needs gl/, lib/ and several scene files that are missing.
import { buildWord, fontsReady } from './scene/type.js?v=2';
import { initUniverse } from './scene2/boot2.js?v=2';
import { initChrono } from './scene3/boot3.js?v=4';
import { initGallery } from './scene4/boot4.js?v=2';
import { initFinale } from './scene6/boot6.js?v=2';
import { initFx } from './fx.js?v=1';
import { initSfx } from './sfx.js?v=2';

const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const man = new Image();
man.src = 'public/fin/man.png?v=4';

// the word, filled with a red-to-cream wash and a little wear
function paintedWord(capPx) {
  const word = buildWord(capPx);
  const g = word.canvas.getContext('2d');
  g.globalCompositeOperation = 'source-atop';
  const fill = g.createLinearGradient(0, 0, 0, word.height);
  fill.addColorStop(0, '#ff2a2b');
  fill.addColorStop(1, '#8d0d10');
  g.fillStyle = fill;
  g.fillRect(0, 0, word.width, word.height);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.35})`;
    g.fillRect(Math.random() * word.width, Math.random() * word.height,
      Math.random() * 3 + 1, Math.random() * 3 + 1);
  }
  return word;
}

function drawHero() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = innerWidth;
  const h = innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);

  const ember = g.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, Math.max(w, h) * 0.6);
  ember.addColorStop(0, '#2b0506');
  ember.addColorStop(1, '#000');
  g.fillStyle = ember;
  g.fillRect(0, 0, w, h);

  const capH = Math.min(h * 0.532, (w * 0.934) / 3.121);
  const word = paintedWord(Math.round(capH * dpr));
  const k = capH / word.ink.h;
  g.drawImage(word.canvas, w / 2 - (word.ink.x + word.ink.w / 2) * k,
    h * 0.536 - (word.ink.y + word.ink.h / 2) * k, word.width * k, word.height * k);

  if (man.naturalWidth) {
    const mh = Math.min(h * (w < h ? 0.7 : 0.86), (w * 0.9) * man.naturalHeight / man.naturalWidth);
    const mw = mh * man.naturalWidth / man.naturalHeight;
    g.drawImage(man, (w - mw) / 2, h - mh, mw, mh);
  }
}

function buildFurniture() {
  const fill = (el, n) => {
    for (let i = 0; el && i < n; i++) {
      const dot = document.createElement('i');
      dot.style.setProperty('--i', i);
      el.appendChild(dot);
    }
  };
  fill($('arrowsL'), 5);
  fill($('arrowsR'), 5);
  fill($('dotsBR'), 32);
  document.querySelectorAll('.hdr__nav li').forEach((li, i) => li.style.setProperty('--i', i));

  const rule = () => {
    const y = $('hdr').offsetHeight - 1;
    $('hdrRulePath').setAttribute('points', `0,${y} ${innerWidth},${y}`);
    $('hdrRule').style.setProperty('--len', innerWidth);
  };
  rule();
  addEventListener('resize', rule);
}

function bindMenu() {
  const burger = $('burger');
  const menu = $('menu');
  menu.querySelectorAll('a').forEach((a, i) => a.style.setProperty('--i', i));
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    root.classList.toggle('is-menu', open);
    if (open) menu.hidden = false;
    else setTimeout(() => { if (!root.classList.contains('is-menu')) menu.hidden = true; }, 500);
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
}

async function main() {
  buildFurniture();
  bindMenu();
  initSfx();
  await Promise.all([fontsReady(), man.decode().catch(() => {})]);
  drawHero();
  addEventListener('resize', drawHero);

  $('boot').classList.add('is-done');
  root.classList.remove('is-booting');
  ['header', 'welcome', 'artist', 'legend', 'arrows', 'dots'].forEach((name, i) => {
    setTimeout(() => root.classList.add(`is-${name}`), 200 + i * 180);
  });

  // the hero is fixed behind the page, so hide it once it is scrolled past
  new IntersectionObserver(([e]) => {
    document.querySelector('.stage-wrap').style.visibility = e.isIntersecting ? '' : 'hidden';
  }).observe(document.querySelector('.hero-spacer'));

  // highlight the menu item for the section in view
  const links = document.querySelectorAll('a[data-nav][href^="#"]');
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const id = e.target.classList.contains('hero-spacer') ? 'top' : e.target.id;
      const key = { universe: 'skills', gallery: 'work', chrono: 'chrono' }[id] || id;
      links.forEach((a) => a.classList.toggle('is-active', a.hash === `#${key}`));
    }
  }, { rootMargin: '-45% 0px -45% 0px' });
  document.querySelectorAll('.hero-spacer, .flow > section, #fin').forEach((s) => spy.observe(s));

  for (const init of [initUniverse, initChrono, initGallery, initFinale, initFx]) {
    Promise.resolve(init()).catch((e) => console.warn('[khayum]', e));
  }
}

main();
