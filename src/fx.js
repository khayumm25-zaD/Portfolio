// Shared atmosphere for the page: embers, scroll reveals, pointer depth and
// a reading-progress line. Everything here is decoration; with reduced motion
// none of it runs and the page reads exactly the same.

// sparks drifting upward; returns a switch so they only draw while visible
export function embers(canvas, count = 70) {
  const g = canvas.getContext('2d');
  const dots = Array.from({ length: count }, () => ({
    x: Math.random(), y: Math.random(), r: 0.6 + Math.random() ** 3 * 2.6,
    v: 0.00025 + Math.random() * 0.0009, p: Math.random() * 7,
  }));
  let frame = 0;
  const draw = (t) => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    g.clearRect(0, 0, w, h);
    g.shadowColor = '#ff2a2b';
    g.shadowBlur = 8;
    for (const d of dots) {
      d.y = (d.y - d.v + 1) % 1;
      g.fillStyle = `rgba(255, ${70 + d.r * 40}, 60, ${d.y * (0.35 + 0.35 * Math.sin(t / 600 + d.p))})`;
      g.beginPath();
      g.arc((d.x + Math.sin(t / 2400 + d.p) * 0.012) * w, d.y * h, d.r, 0, Math.PI * 2);
      g.fill();
    }
    frame = requestAnimationFrame(draw);
  };
  return (on) => {
    cancelAnimationFrame(frame);
    if (on) frame = requestAnimationFrame(draw);
  };
}

function addEmbers(host, watch, count, after) {
  const c = document.createElement('canvas');
  c.className = 'fx-embers';
  c.setAttribute('aria-hidden', 'true');
  if (after) after.after(c); else host.prepend(c);
  const fire = embers(c, count);
  new IntersectionObserver(([e]) => fire(e.isIntersecting)).observe(watch);
}

// pointer position over an area, as -0.5..0.5 from its middle
function follow(area, move) {
  area.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = area.getBoundingClientRect();
    move((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  });
  area.addEventListener('pointerleave', () => move(0, 0));
}

export function initFx() {
  const bar = document.createElement('i');
  bar.className = 'fx-progress';
  document.body.appendChild(bar);
  const progress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.scale = `${max > 0 ? scrollY / max : 0} 1`;
  };
  addEventListener('scroll', progress, { passive: true });
  progress();

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('fx');

  // hero: embers, and the poster leans toward the pointer
  const stage = document.getElementById('stage');
  addEmbers(document.querySelector('.stage-wrap'), document.querySelector('.hero-spacer'), 60, stage);
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || scrollY > innerHeight) return;
    stage.style.transform = `scale(1.03) translate(${(0.5 - e.clientX / innerWidth) * 16}px, ${(0.5 - e.clientY / innerHeight) * 10}px)`;
  });

  // headings and cards rise in as they are reached
  const reveal = new IntersectionObserver((entries) => {
    let n = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.style.setProperty('--d', `${n++ * 90}ms`);
      e.target.classList.add('is-in');
      reveal.unobserve(e.target);
    }
  }, { threshold: 0.15 });
  document.querySelectorAll('.info h2, .info article').forEach((el) => {
    el.classList.add('fx-rise');
    el.querySelectorAll('.tags li').forEach((li, i) => li.style.setProperty('--i', i));
    reveal.observe(el);
  });

  // cards tilt, with a red light under the pointer
  document.querySelectorAll('.info article').forEach((card) => {
    follow(card, (x, y) => {
      card.style.setProperty('--mx', `${(x + 0.5) * 100}%`);
      card.style.setProperty('--my', `${(y + 0.5) * 100}%`);
      card.style.setProperty('--rx', `${-y * 6}deg`);
      card.style.setProperty('--ry', `${x * 6}deg`);
    });
  });
  document.querySelectorAll('.info').forEach((s) => addEmbers(s, s, 45));

  // projects: screens fly in, then the room shifts with the pointer
  const gallery = document.querySelector('.gallery__pin');
  const deck = document.getElementById('galleryDeck');
  addEmbers(gallery, gallery, 60, document.getElementById('galleryStage'));
  follow(gallery, (x, y) => {
    deck.style.transform = `translate(${-x * 34}px, ${-y * 18}px)`;
    const person = document.getElementById('galleryPerson');
    if (person) person.style.transform = `translate(${x * 16}px, 0)`;
  });
  new IntersectionObserver(([e], seen) => {
    if (!e.isIntersecting) return;
    gallery.classList.add('is-in');
    seen.disconnect();
  }, { threshold: 0.35 }).observe(gallery);

  // closing shot: embers behind him, and he stands off the wall
  const fin = document.querySelector('.fin__pin');
  const man = document.getElementById('finMan');
  addEmbers(document.getElementById('finStage1'), fin, 110, document.getElementById('finBack'));
  follow(fin, (x, y) => {
    man.style.transform = `translate(${x * 22}px, ${Math.max(0, y * 8)}px)`;
    document.getElementById('finBack').style.transform = `scale(1.04) translate(${-x * 14}px, ${-y * 8}px)`;
  });
}
