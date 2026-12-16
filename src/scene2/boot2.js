// Scene two's lifecycle — the supplied film, presented.
//
// The section IS the reference video, played as delivered (video and audio
// untouched; the moov atom already sits up front for instant start). It starts
// muted - browsers only autoplay silent video - and the sound comes on with
// the first click, tap or key press, unless the visitor switched it off. What this file adds is presentation: the film
// arrives from black when the section is reached, decodes only while it is
// actually on screen, and a veil breathes to black across the loop point so
// the 10-second wrap is never seen as a cut.
//
// The procedural WebGL version of this room (universe.js, ribbon.js,
// particles.js, shaders2.js) is parked, not deleted — swap this module's
// implementation back if the live, pointer-reactive variant is ever wanted.

const SEAM = 0.45;   // seconds of veil on each side of the wrap

export async function initUniverse() {
  const section = document.getElementById('universe');
  const film = document.getElementById('uniFilm');
  const veil = document.getElementById('uniVeil');
  if (!section || !film || !veil) return null;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { visible: false, raf: 0, entered: false, dip: 1 };

  // ---- sound ----------------------------------------------------------------
  // wanted: the visitor's choice (remembered). unlocked: the browser has seen a
  // real gesture, so unmuted playback is allowed.
  const KEY = 'khayum:sound';
  const btn = document.getElementById('uniSound');
  const label = btn?.querySelector('.uni-sound__label');
  let wanted = true;
  try { wanted = localStorage.getItem(KEY) !== 'off'; } catch (_) {}
  let unlocked = !!navigator.userActivation?.hasBeenActive;
  const audible = () => wanted && unlocked;

  const syncSound = () => {
    film.muted = !audible();
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(audible()));
    label.textContent = audible() ? 'Sound on' : (wanted ? 'Tap for sound' : 'Sound off');
    btn.setAttribute('aria-label', audible() ? 'Mute the film' : 'Play the film with sound');
  };
  // volume follows the loop-seam veil, so the 10-second wrap is never heard as a cut
  const setVolume = () => { film.volume = Math.max(0, Math.min(1, state.dip)); };

  btn?.addEventListener('click', (e) => {
    e.stopPropagation();
    unlocked = true;
    wanted = !audible();
    try { localStorage.setItem(KEY, wanted ? 'on' : 'off'); } catch (_) {}
    syncSound();
    if (state.visible && film.paused) play();
  });
  // the first gesture anywhere on the page switches the sound on
  const unlock = (e) => {
    // the button decides for itself on click; unlocking here first would flip it twice
    if (unlocked || e.target?.closest?.('#uniSound')) return;
    unlocked = true;
    syncSound();
    if (state.visible && film.paused) play();
  };
  for (const ev of ['pointerdown', 'keydown', 'touchend']) {
    window.addEventListener(ev, unlock, { passive: true });
  }
  syncSound();

  const play = () => {
    film.play().catch(() => {
      // unmuted playback refused: fall back to the silent film, keep the wish
      if (!film.muted) { unlocked = false; syncSound(); film.play().catch(() => {}); return; }
      // autoplay refused: arm a one-shot retry on the first real interaction
      const retry = () => { film.play().catch(() => {}); };
      window.addEventListener('pointerdown', retry, { once: true });
      window.addEventListener('scroll', retry, { once: true });
    });
  };

  // ---- the loop seam ------------------------------------------------------
  // rVFC only fires while frames are actually being decoded, so this costs
  // nothing when the section is off screen or the film is paused
  const watchSeam = () => {
    const tick = () => {
      if (!state.visible) return;
      const d = film.duration || 10;
      const t = film.currentTime;
      const toEnd = d - t;
      const dip = Math.min(1, Math.min(t, Math.max(toEnd, 0)) / SEAM);
      state.dip = dip;
      setVolume();
      // fully dark only in the last/first breath of the wrap
      veil.style.opacity = state.entered ? String((1 - dip) * 0.92) : '1';
      state.raf = film.requestVideoFrameCallback
        ? film.requestVideoFrameCallback(tick)
        : requestAnimationFrame(tick);
    };
    state.raf = film.requestVideoFrameCallback
      ? film.requestVideoFrameCallback(tick)
      : requestAnimationFrame(tick);
  };

  new IntersectionObserver((entries) => {
    for (const e of entries) {
      state.visible = e.isIntersecting;
      if (e.isIntersecting) {
        if (!state.entered) {
          state.entered = true;
          section.classList.add('is-on');
          veil.style.opacity = '0';
        }
        if (reduced) {
          // honour the preference: hold the film as a still
          film.currentTime = Math.min(6.5, (film.duration || 10) * 0.6);
          film.pause();
          veil.style.opacity = '0';
        } else {
          play();
          watchSeam();
        }
      } else {
        film.pause();
      }
    }
  }, { threshold: 0.30 }).observe(section);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') film.pause();
    else if (state.visible && !reduced) play();
  });

  film.addEventListener('error', () => section.classList.add('is-fallback'),
    { once: true });

  // warm the film once the page is otherwise idle, so scrolling into the
  // section never waits on a 3 MB fetch
  window.addEventListener('load', () => {
    if (!state.entered && film.preload !== 'auto') {
      film.preload = 'auto';
      film.load();
    }
  }, { once: true });

  return { film, section };
}
