/* =================================================================
   UNTUK KAMU — script
   -----------------------------------------------------------------
   Menghidupkan semua yang sudah "dijanjikan" oleh style.css:

     - preloader               -> #preloader (class .is-hidden)
     - starfield ambient       -> canvas #starCanvas
     - partikel melayang       -> #particles (elemen .particle)
     - progress bar scroll     -> #progressBar
     - toggle musik latar      -> #musicToggle + #bgMusic
     - reveal saat discroll    -> [data-reveal] / [data-stagger] (--i)
     - efek mengetik           -> #heroTitle & .letter-line (.typing-cursor)
     - sekuens "menghubungkan" -> #connectStatus & #waveform
     - swap kartu game         -> #swapBtn, .game-stage (.is-swapping)

   Semua durasi yang dikontrol lewat JS menghormati
   prefers-reduced-motion, selaras dengan aturan reduced-motion
   yang sudah ada di style.css.
   ================================================================= */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  /* ---------- utilitas ---------- */

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  function debounce(fn, wait) {
    let t;
    return function debounced(...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  // Durasi normal, atau versi singkat kalau user minta reduced motion.
  const motionDelay = (normalMs, reducedMs = 0) =>
    prefersReducedMotion ? reducedMs : normalMs;

  // Ketik teks karakter-per-karakter ke sebuah elemen, dengan
  // .typing-cursor (didefinisikan di style.css) aktif selama proses.
  function typeText(el, text, baseSpeed, onDone) {
    el.textContent = '';
    if (!text) {
      if (onDone) onDone();
      return;
    }
    if (prefersReducedMotion || baseSpeed <= 0) {
      el.textContent = text;
      if (onDone) onDone();
      return;
    }
    el.classList.add('typing-cursor');
    let i = 0;
    (function step() {
      if (i < text.length) {
        el.textContent += text.charAt(i);
        i++;
        const jitter = Math.random() * baseSpeed * 0.6 - baseSpeed * 0.3;
        setTimeout(step, Math.max(16, baseSpeed + jitter));
      } else {
        el.classList.remove('typing-cursor');
        if (onDone) onDone();
      }
    })();
  }

  /* ============ 0. PRELOADER + PEMBUKA HERO ============ */

  function initPreloader() {
    const preloader = document.getElementById('preloader');
    if (!preloader) {
      initHeroSequence();
      return;
    }
    const minDelay = motionDelay(1400, 200);
    const start = Date.now();

    function reveal() {
      const remaining = Math.max(0, minDelay - (Date.now() - start));
      setTimeout(() => {
        preloader.classList.add('is-hidden');
        initHeroSequence();
      }, remaining);
    }

    if (document.readyState === 'complete') {
      reveal();
    } else {
      window.addEventListener('load', reveal, { once: true });
    }
  }

  function initHeroSequence() {
    const badge = document.querySelector('#hero .badge[data-reveal]');
    const heroTitle = document.getElementById('heroTitle');
    const heroSub = document.querySelector('#hero .hero-sub[data-reveal]');
    const scrollCue = document.querySelector('#hero .scroll-cue[data-reveal]');
    if (!heroTitle) return;

    const fullText = heroTitle.textContent.trim();

    if (badge) badge.classList.add('is-visible');

    setTimeout(() => {
      typeText(heroTitle, fullText, 68, () => {
        if (heroSub) heroSub.classList.add('is-visible');
        if (scrollCue) scrollCue.classList.add('is-visible');
      });
    }, motionDelay(550, 100));
  }

  /* ============ STARFIELD (canvas ambient) ============ */

  function initStarfield() {
    const canvas = document.getElementById('starCanvas');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');

    const palette = {
      paper: '244, 239, 230',
      signal: '124, 134, 232',
      honey: '240, 169, 78'
    };
    const pickHue = () => {
      const r = Math.random();
      if (r < 0.82) return 'paper';
      return r < 0.91 ? 'signal' : 'honey';
    };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];

    function generateStars() {
      const count = Math.round(clamp((width * height) / 6000, 70, 220));
      stars = Array.from({ length: count }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: Math.random() * 1.1 + 0.35,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.5 + 0.25,
        hue: pickHue()
      }));
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      generateStars();
    }

    function paint(time) {
      ctx.clearRect(0, 0, width, height);
      const t = time / 1000;
      stars.forEach((s) => {
        const twinkle = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
        const alpha = 0.15 + twinkle * 0.65;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${palette[s.hue]}, ${alpha.toFixed(3)})`;
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function loop(time) {
      paint(time);
      if (!prefersReducedMotion) {
        requestAnimationFrame(loop);
      }
    }

    resize();
    window.addEventListener(
      'resize',
      debounce(() => {
        resize();
        if (prefersReducedMotion) paint(performance.now());
      }, 200)
    );
    requestAnimationFrame(loop);
  }

  /* ============ PARTIKEL MELAYANG (ambient) ============ */

  function initParticles() {
    const container = document.getElementById('particles');
    if (!container || prefersReducedMotion) return;

    const count = clamp(Math.round(window.innerWidth / 30), 18, 40);
    const frag = document.createDocumentFragment();

    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'particle';
      const size = (Math.random() * 2.4 + 1.4).toFixed(1);
      const dur = Math.random() * 14 + 12;
      const delay = -(Math.random() * dur);
      p.style.left = `${(Math.random() * 100).toFixed(2)}%`;
      p.style.setProperty('--size', `${size}px`);
      p.style.setProperty('--dur', `${dur.toFixed(1)}s`);
      p.style.setProperty('--delay', `${delay.toFixed(1)}s`);
      frag.appendChild(p);
    }
    container.appendChild(frag);
  }

  /* ============ PROGRESS BAR SCROLL ============ */

  function initScrollProgress() {
    const bar = document.getElementById('progressBar');
    if (!bar) return;
    let ticking = false;

    function update() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? clamp(scrollTop / docHeight, 0, 1) : 0;
      bar.style.width = `${(progress * 100).toFixed(2)}%`;
      ticking = false;
    }

    function onScroll() {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* ============ TOGGLE MUSIK LATAR ============ */

  function initMusicToggle() {
    const btn = document.getElementById('musicToggle');
    const audio = document.getElementById('bgMusic');
    if (!btn || !audio) return;

    function setPlayingUI(isPlaying) {
      btn.classList.toggle('is-playing', isPlaying);
      btn.setAttribute('aria-pressed', String(isPlaying));
    }

    btn.addEventListener('click', () => {
      playSfx('click', { volume: 0.28 });
      startBackgroundMusic();
      if (audio.paused) {
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => setPlayingUI(false));
        }
      } else {
        audio.pause();
      }
    });

    audio.addEventListener('play', () => setPlayingUI(true));
    audio.addEventListener('pause', () => setPlayingUI(false));
    audio.addEventListener('error', () => setPlayingUI(false));
  }

  const audioPaths = {
    background: 'assets/music/background.mp3',
    ending: 'assets/music/ending.mp3',
    sfx: {
      click: 'assets/sfx/click.wav',
      whoosh: 'assets/sfx/whoosh.wav',
      cardFlip: 'assets/sfx/card-flip.wav',
      bell: 'assets/sfx/bell.wav',
      wind: 'assets/sfx/wind.wav'
    }
  };

  const audioState = {
    bgAudio: null,
    endingAudio: null,
    ambienceAudio: null,
    initialAudioStarted: false,
    currentStage: 'opening',
    pendingStage: null,
    endingHandled: false
  };

  const sectionVolume = {
    opening: 0.08,
    story: 0.28,
    blazing: 0.42,
    love: 0.28,
    letter: 0.16
  };

  const fadeHandles = new WeakMap();

  function clampVolume(value) {
    return clamp(value, 0, 1);
  }

  function createAudioElement(src, loop = false) {
    const audio = new Audio(src);
    audio.preload = 'auto';
    audio.loop = loop;
    audio.volume = 0;
    audio.muted = false;
    audio.addEventListener('error', () => {});
    return audio;
  }

  function fadeAudio(audio, targetVolume, duration = 2000, onComplete) {
    if (!audio || typeof audio.volume !== 'number') return;
    const startVolume = audio.volume;
    const target = clampVolume(targetVolume);
    const delta = target - startVolume;
    const startTime = performance.now();

    if (fadeHandles.has(audio)) {
      cancelAnimationFrame(fadeHandles.get(audio));
    }

    function step(now) {
      const progress = duration <= 0 ? 1 : clamp((now - startTime) / duration, 0, 1);
      audio.volume = clampVolume(startVolume + delta * progress);
      if (progress < 1) {
        fadeHandles.set(audio, requestAnimationFrame(step));
      } else {
        fadeHandles.delete(audio);
        if (typeof onComplete === 'function') {
          onComplete();
        }
      }
    }

    fadeHandles.set(audio, requestAnimationFrame(step));
  }

  function playSfx(name, options = {}) {
    const path = audioPaths.sfx[name];
    if (!path) return;

    const audio = new Audio(path);
    audio.preload = 'auto';
    audio.volume = clampVolume(options.volume ?? 0.85);
    audio.muted = false;
    audio.addEventListener('error', () => {});
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {});
    }
    return audio;
  }

  function initAudioSystem() {
    const bgAudio = document.getElementById('bgMusic');
    if (!bgAudio) return;

    audioState.bgAudio = bgAudio;
    bgAudio.loop = true;
    bgAudio.preload = 'auto';
    bgAudio.volume = 0;
    bgAudio.muted = false;
    bgAudio.src = audioPaths.background;
    bgAudio.load();

    audioState.endingAudio = createAudioElement(audioPaths.ending, false);
    audioState.endingAudio.addEventListener('error', () => {
      audioState.endingAudio = null;
    });

    audioState.ambienceAudio = createAudioElement(audioPaths.sfx.wind, true);
    audioState.ambienceAudio.addEventListener('error', () => {
      audioState.ambienceAudio = null;
    });

    initTapToBegin();
    initAudioSectionObserver();
  }

  function initTapToBegin() {
    function beginAudio() {
      startBackgroundMusic();
    }

    document.addEventListener('pointerdown', beginAudio, {
      capture: true,
      once: true,
      passive: true
    });
    document.addEventListener('keydown', beginAudio, {
      capture: true,
      once: true,
      passive: true
    });
  }

  function startBackgroundMusic() {
    if (audioState.initialAudioStarted) return;
    audioState.initialAudioStarted = true;

    const bgAudio = audioState.bgAudio;
    if (!bgAudio) return;

    bgAudio.volume = 0;
    const playPromise = bgAudio.play();
    if (playPromise !== undefined) {
      playPromise
        .catch(() => {})
        .then(() => fadeAudio(bgAudio, sectionVolume.opening, 3000));
    } else {
      fadeAudio(bgAudio, sectionVolume.opening, 3000);
    }

    if (audioState.ambienceAudio) {
      const ambience = audioState.ambienceAudio;
      const ambiencePromise = ambience.play();
      if (ambiencePromise !== undefined) {
        ambiencePromise.catch(() => {}).then(() => {
          fadeAudio(ambience, 0.08, 4000);
        });
      } else {
        fadeAudio(ambience, 0.08, 4000);
      }
    }

    if (audioState.pendingStage) {
      applyAudioStage(audioState.pendingStage);
      audioState.pendingStage = null;
    }
  }

  function applyAudioStage(sectionId) {
    if (audioState.endingHandled) return;
    const audioStageMap = {
      meet: 'story',
      game: 'blazing',
      love: 'love',
      letter: 'letter',
      ending: 'ending'
    };

    const stage = audioStageMap[sectionId];
    if (!stage || stage === audioState.currentStage) return;
    audioState.currentStage = stage;

    if (!audioState.initialAudioStarted) {
      audioState.pendingStage = sectionId;
      return;
    }

    if (stage === 'ending') {
      handleEndingStage();
      return;
    }

    const targetVolume = sectionVolume[stage] ?? sectionVolume.story;
    fadeAudio(audioState.bgAudio, targetVolume, 2000);
  }

  function handleEndingStage() {
    if (audioState.endingHandled) return;
    audioState.endingHandled = true;

    const bgAudio = audioState.bgAudio;
    if (!bgAudio) return;

    if (audioState.endingAudio) {
      const ending = audioState.endingAudio;
      ending.volume = 0;
      const playPromise = ending.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          fadeAudio(bgAudio, 0, 6000, () => {
            if (!bgAudio.paused) bgAudio.pause();
          });
        });
      }
      fadeAudio(bgAudio, 0, 6000, () => {
        if (!bgAudio.paused) bgAudio.pause();
      });
      fadeAudio(ending, 0.32, 6000);
    } else {
      fadeAudio(bgAudio, 0, 6000, () => {
        if (!bgAudio.paused) bgAudio.pause();
      });
    }
  }

  function initAudioSectionObserver() {
    const sections = ['meet', 'game', 'love', 'letter', 'ending']
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (sections.length === 0 || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            applyAudioStage(entry.target.id);
          }
        });
      },
      { threshold: 0.4, rootMargin: '0px 0px -20% 0px' }
    );

    sections.forEach((section) => observer.observe(section));
  }

  /* ============ SISTEM REVEAL: [data-reveal] + [data-stagger] ============ */

  function initStaggerIndices() {
    document.querySelectorAll('[data-stagger]').forEach((group) => {
      Array.from(group.children).forEach((child, i) => {
        child.style.setProperty('--i', i);
      });
    });
  }

  function initRevealObserver() {
    const targets = Array.from(document.querySelectorAll('[data-reveal]')).filter(
      (el) => !el.closest('#hero')
    );

    function reveal(el) {
      el.classList.add('is-visible');
      if (el.classList.contains('connect-card')) {
        runConnectSequence();
      }
    }

    if (!('IntersectionObserver' in window)) {
      targets.forEach(reveal);
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
    );

    targets.forEach((el) => observer.observe(el));
  }

  /* ============ SEKUENS "MENGHUBUNGKAN" (section Discord) ============ */

  let connectSequenceStarted = false;
  function runConnectSequence() {
    if (connectSequenceStarted) return;
    connectSequenceStarted = true;

    const status = document.getElementById('connectStatus');
    const waveform = document.getElementById('waveform');
    if (!status) return;
    status.setAttribute('aria-live', 'polite');

    setTimeout(() => {
      status.textContent = 'tersambung.';
      if (waveform) waveform.hidden = false;
    }, motionDelay(2000, 150));
  }

  /* ============ SURAT: mengetik baris demi baris ============ */

  function initLetterTyping() {
    const section = document.getElementById('letter');
    const lines = Array.from(document.querySelectorAll('#letter .letter-line'));
    if (!section || lines.length === 0) return;

    const originals = lines.map((line) => line.textContent.trim());
    lines.forEach((line) => {
      line.textContent = '';
    });

    let started = false;

    function runSequence() {
      if (started) return;
      started = true;

      const gap = motionDelay(260, 0);
      const emphasisGap = motionDelay(500, 0);
      const charSpeed = motionDelay(32, 0);

      let idx = 0;
      function typeNext() {
        if (idx >= lines.length) return;
        const line = lines[idx];
        const text = originals[idx];
        const isEmphasis = line.classList.contains('letter-line--emphasis');
        const preGap = idx === 0 ? 0 : isEmphasis ? emphasisGap : gap;
        setTimeout(() => {
          typeText(line, text, charSpeed, () => {
            idx++;
            typeNext();
          });
        }, preGap);
      }
      typeNext();
    }

    if (!('IntersectionObserver' in window)) {
      runSequence();
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setTimeout(runSequence, motionDelay(400, 0));
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3 }
    );
    observer.observe(section);
  }

  /* ============ GAME: swap kartu (momen Blazing 8s) ============ */

  function initGameSwap() {
    const stage = document.querySelector('.game-stage');
    const btn = document.getElementById('swapBtn');
    const handA = document.querySelector('.hand--a');
    const handB = document.querySelector('.hand--b');
    const hint = document.getElementById('gameHint');
    const result = document.getElementById('gameResult');
    if (!stage || !btn || !handA || !handB) return;

    const throwDelay = motionDelay(520, 0);
    const throwStagger = motionDelay(160, 0);
    const flipHalf = motionDelay(400, 0);

    let swapPhase = 'idle';
    let whooshPlayed = false;
    let flipPlayed = false;

    const onTransitionStart = (event) => {
      if (event.propertyName !== 'transform') return;
      if (swapPhase !== 'forward') return;
      if (whooshPlayed) return;
      whooshPlayed = true;
      playSfx('whoosh', { volume: 0.32 });
    };

    const onTransitionEnd = (event) => {
      if (event.propertyName !== 'transform') return;
      if (swapPhase === 'forward' && stage.classList.contains('is-swapping')) {
        if (!flipPlayed) {
          flipPlayed = true;
          playSfx('cardFlip', { volume: 0.32 });
          swapPhase = 'mid';
        }
      } else if (swapPhase === 'mid' && !stage.classList.contains('is-swapping')) {
        swapPhase = 'finished';
        if (hint) hint.classList.add('is-hidden');
        if (result) result.classList.add('is-visible');
        btn.disabled = true;
        setTimeout(() => playSfx('bell', { volume: 0.32 }), 250);
        handA.removeEventListener('transitionstart', onTransitionStart);
        handA.removeEventListener('transitionend', onTransitionEnd);
        handB.removeEventListener('transitionstart', onTransitionStart);
        handB.removeEventListener('transitionend', onTransitionEnd);
      }
    };

    btn.addEventListener('click', () => {
      if (btn.disabled) return;

      const cardB = handB.lastElementChild;
      const cardA = handA.querySelector('.pcard--special') || handA.lastElementChild;
      if (!cardB || !cardA) return;

      whooshPlayed = false;
      flipPlayed = false;
      swapPhase = 'idle';

      handA.addEventListener('transitionstart', onTransitionStart);
      handA.addEventListener('transitionend', onTransitionEnd);
      handB.addEventListener('transitionstart', onTransitionStart);
      handB.addEventListener('transitionend', onTransitionEnd);

      cardB.classList.add('is-thrown');
      setTimeout(() => cardA.classList.add('is-thrown'), throwStagger);

      setTimeout(() => {
        if (cardB.parentElement === handB) {
          handB.removeChild(cardB);
        }
        if (cardA.parentElement === handA) {
          handA.removeChild(cardA);
        }
        swapPhase = 'forward';
        stage.classList.add('is-swapping');
      }, throwDelay + throwStagger);

      setTimeout(() => {
        const temp = handA.innerHTML;
        handA.innerHTML = handB.innerHTML;
        handB.innerHTML = temp;
        stage.classList.remove('is-swapping');
      }, throwDelay + throwStagger + flipHalf);
    });
  }

  /* ============ BOOTSTRAP ============ */

  function init() {
    initPreloader();
    initStarfield();
    initParticles();
    initScrollProgress();
    initAudioSystem();
    initMusicToggle();
    initStaggerIndices();
    initRevealObserver();
    initLetterTyping();
    initGameSwap();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
