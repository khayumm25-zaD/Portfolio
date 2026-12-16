// Rebuilt: the project screens, placed from the measured boxes in layout4.js.
import { FRAME, CARDS, PORTRAIT, PERSON } from './layout4.js';

export function initGallery() {
  const section = document.getElementById('gallery');
  const pin = section.querySelector('.gallery__pin');
  const deck = document.getElementById('galleryDeck');
  const canvas = document.getElementById('galleryStage');
  const num = document.getElementById('galleryNum');
  const person = document.getElementById('galleryPerson');

  const cards = CARDS.map((card, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'screen';
    b.setAttribute('aria-label', card.title);
    b.innerHTML = `<img src="public/projects/${card.id}.png" alt=""><span>${card.title}</span>`;
    b.style.animationDelay = `${-i * 0.7}s`;
    const show = () => { num.textContent = String(i + 1).padStart(2, '0'); };
    b.addEventListener('pointerenter', show);
    b.addEventListener('focus', show);
    deck.appendChild(b);
    return b;
  });

  const place = (el, x, y, w, h) => {
    Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  };

  function layout() {
    const w = pin.clientWidth;
    const h = pin.clientHeight;
    const portrait = w / h < 0.95;
    // contain rather than cover, so no screen is cut off
    const s = Math.min(w / FRAME[0], h / FRAME[1]);
    const ox = (w - FRAME[0] * s) / 2;
    const oy = (h - FRAME[1] * s) / 2;

    // the figure stands on the floor rings; on phones, between the two lowest screens
    if (!portrait) place(person, ox + PERSON.x * s, oy + PERSON.y * s, PERSON.w * s, PERSON.h * s);
    else place(person, w * 0.38, h * 0.62, w * 0.24, h * 0.28);

    CARDS.forEach((card, i) => {
      const [bx, by, bw, bh] = card.box;
      const p = PORTRAIT.get(i);
      cards[i].hidden = portrait && !p;
      if (!portrait) place(cards[i], ox + bx * s, oy + by * s, bw * s, bh * s);
      else if (p) {
        const cw = p.w * w;
        const ch = cw * bh / bw;
        place(cards[i], p.cx * w - cw / 2, p.cy * h - ch / 2, cw, ch);
      }
      cards[i].style.zIndex = Math.round(card.depth * 10) + 1;
    });

    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    const glow = g.createRadialGradient(w / 2, h * 0.82, 0, w / 2, h * 0.82, w * 0.4);
    glow.addColorStop(0, 'rgba(150,20,20,.35)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,90,80,.4)';
    for (const [rx, ry] of [[372, 80], [240, 57]]) {
      g.beginPath();
      g.ellipse(w / 2, portrait ? h * 0.89 : oy + 738 * s, rx * s, ry * s, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }

  addEventListener('resize', layout);
  layout();
}
