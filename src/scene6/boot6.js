// Rebuilt: the closing shot, drawn from plate.jpg and man.png.
export async function initFinale() {
  const fin = document.getElementById('fin');
  const back = document.getElementById('finBack');
  const front = document.getElementById('finMan');
  const load = (src) => {
    const img = new Image();
    img.src = src;
    return img.decode().then(() => img);
  };
  const [plate, man] = await Promise.all([load('public/fin/plate.jpg'), load('public/fin/man.png?v=4')]);

  // the second still was not supplied, so no extra scroll room is needed
  fin.style.height = '100svh';

  function draw() {
    const w = fin.clientWidth;
    const h = fin.querySelector('.fin__pin').clientHeight;
    for (const c of [back, front]) { c.width = w; c.height = h; }
    fin.classList.toggle('is-portrait', w / h < 0.95);

    // fit inside the frame: keep the whole name in view
    // on wide screens also leave a margin each side for the captions
    const s = Math.min(h / 900, w / 1040, w / h < 0.95 ? Infinity : (w - 340) / 986);
    back.getContext('2d').drawImage(plate, (w - 1600 * s) / 2, (h - 900 * s) / 2, 1600 * s, 900 * s);
    const mh = Math.min(h * 0.86, w * 0.9 * man.height / man.width);
    const mw = mh * man.width / man.height;
    front.getContext('2d').drawImage(man, (w - mw) / 2, h - mh, mw, mh);
  }

  addEventListener('resize', draw);
  draw();
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) fin.classList.add('is-caps', 'is-bar');
  }, { threshold: 0.3 }).observe(fin);
}
