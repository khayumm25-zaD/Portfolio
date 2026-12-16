// Sound effects, synthesised in the browser (no audio files).
// Browsers only allow audio after a click, tap or key press, so nothing plays
// before that. Shares the film's on/off preference.
const KEY = 'khayum:sound';
let ctx;
let noise;

const on = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
const ready = () => ctx && ctx.state === 'running' && on();

function tone(from, to, dur, vol, type = 'sine') {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

function whoosh(dur = 0.7, vol = 0.12) {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  const band = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = noise;
  band.type = 'bandpass';
  band.frequency.setValueAtTime(200, t);
  band.frequency.exponentialRampToValueAtTime(2400, t + dur);
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + dur * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(band).connect(gain).connect(ctx.destination);
  src.start(t);
  src.stop(t + dur);
}

const tick = () => ready() && tone(1800, 900, 0.05, 0.05, 'triangle');
const thump = () => ready() && tone(180, 50, 0.22, 0.25);
const boom = () => { if (ready()) { tone(110, 32, 1.2, 0.4); whoosh(0.9, 0.16); } };

export function initSfx() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  let opened = false;

  const unlock = () => {
    if (!ctx) {
      ctx = new Audio();
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ctx.resume().then(() => { if (!opened) { opened = true; boom(); } });
  };
  addEventListener('pointerdown', unlock, true);
  addEventListener('keydown', unlock, true);

  // hover: one tick each time the pointer enters a control
  const HOT = 'a, button, .screen, .year';
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest(HOT);
    if (el && !el.contains(e.relatedTarget)) tick();
  });
  document.addEventListener('click', (e) => { if (e.target.closest(HOT)) thump(); });

  // a whoosh as each new section arrives
  let current = null;
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting && e.target !== current) {
        current = e.target;
        if (ready()) whoosh();
      }
    }
  }, { threshold: 0.5 });
  document.querySelectorAll('#universe, #chrono, #gallery, #fin').forEach((s) => seen.observe(s));

  // on/off switch, kept in step with the film's own button
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sfx';
  const paint = () => {
    btn.textContent = on() ? '🔊' : '🔇';
    btn.setAttribute('aria-label', on() ? 'Turn sound off' : 'Turn sound on');
  };
  btn.addEventListener('click', () => {
    const film = document.getElementById('uniSound');
    const next = on() ? 'off' : 'on';
    // let the film's button flip too when it disagrees with the new setting
    if (film && (film.getAttribute('aria-pressed') === 'true') !== (next === 'on')) film.click();
    try { localStorage.setItem(KEY, next); } catch {}
    paint();
  });
  document.getElementById('uniSound')?.addEventListener('click', () => setTimeout(paint));
  paint();
  document.body.appendChild(btn);
}

// the film has its own sound button, so hide ours while that section is on screen
const film = document.getElementById('universe');
if (film) {
  new IntersectionObserver(([e]) => {
    const btn = document.querySelector('.sfx');
    if (btn) btn.style.visibility = e.intersectionRatio > 0.5 ? 'hidden' : '';
  }, { threshold: [0, 0.5, 0.75] }).observe(film);
}
