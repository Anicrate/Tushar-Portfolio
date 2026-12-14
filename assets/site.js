/* Tushar Sahu — Opening Theory · dark luxury edition */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  /* ================= chess board ================= */
  const FILES = 'abcdefgh';
  // filled glyphs for both sides; colour + outline come from CSS (like a digital board)
  const G = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const START = {};
  'RNBQKBNR'.split('').forEach((t, i) => {
    START['w' + t + i] = { g: t, sq: FILES[i] + '1' };
    START['wP' + i] = { g: 'P', sq: FILES[i] + '2' };
    START['b' + t + i] = { g: t.toLowerCase(), sq: FILES[i] + '8' };
    START['bP' + i] = { g: 'p', sq: FILES[i] + '7' };
  });
  const MOVES = [['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3'], ['b8', 'c6'], ['f1', 'b5'], ['a7', 'a6']];
  const positions = [Object.fromEntries(Object.entries(START).map(([id, p]) => [id, p.sq]))];
  MOVES.forEach(([from, to]) => {
    const next = { ...positions[positions.length - 1] };
    next[Object.keys(next).find(k => next[k] === from)] = to;
    positions.push(next);
  });
  const xy = sq => [FILES.indexOf(sq[0]), 8 - Number(sq[1])];

  function makeBoard(el, size) {
    el.classList.add(size);
    let html = '';
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) html += `<div class="sq${(r + f) % 2 ? '' : ' l'}" style="--i:${r + f}"></div>`;
    html += '<div class="hl"></div><div class="hl"></div>';
    Object.entries(START).forEach(([id, p], i) => {
      html += `<div class="pc ${id[0]}" data-id="${id}" style="--i:${i}">${G[p.g]}︎</div>`;
    });
    el.innerHTML = html;
    const pcs = Object.fromEntries($$('.pc', el).map(p => [p.dataset.id, p]));
    const hls = $$('.hl', el);
    return {
      el,
      set(ply) {
        Object.entries(positions[ply]).forEach(([id, sq]) => {
          const [x, y] = xy(sq);
          pcs[id].style.transform = `translate(${x * 100}%, ${y * 100}%)`;
        });
        const mv = MOVES[ply - 1];
        hls.forEach((h, i) => {
          if (!mv) { h.style.opacity = 0; return; }
          const [x, y] = xy(mv[i]);
          h.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
          h.style.opacity = 1;
        });
      }
    };
  }
  const hero = makeBoard($('#board-hero'), 'lg');
  const dock = makeBoard($('#board-dock'), 'sm');
  hero.set(0); dock.set(0);
  let ply = 1, ready = reduce;
  const applyPly = () => { if (ready) { hero.set(ply); dock.set(ply); } };
  if (!reduce) {
    hero.el.classList.add('intro');
    setTimeout(() => { hero.el.classList.remove('intro'); ready = true; applyPly(); }, 1900);
  } else applyPly();

  /* ================= sections → moves ================= */
  const sections = $$('[data-ply]');
  const navSections = sections.filter(s => s.id);
  const playMove = $('.playing-move'), dockMove = $('.dock-move'), dockName = $('.dock-name');
  const mlabel = $('.mlabel'), prevBtn = $('.mprev'), nextBtn = $('.mnext');
  const navLinks = $$('.nav-links a');
  let current = null;
  const flip = (el, text) => {
    if (el.textContent === text) return;
    el.textContent = text;
    if (reduce) return;
    el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip');
  };
  function activate(sec) {
    if (current === sec) return;
    current = sec;
    const { move, name } = sec.dataset;
    flip(playMove, move);
    flip(mlabel, `${move} · ${name}`);
    dockMove.textContent = move; dockName.textContent = name;
    navLinks.forEach(a => a.classList.toggle('on', a.dataset.target === sec.id));
    ply = Number(sec.dataset.ply); applyPly();
    const k = document.querySelector('.pk');
    if (k && !reduce) { k.classList.remove('land'); void k.offsetWidth; k.classList.add('land'); }
    const yours = sec.hasAttribute('data-yourmove');
    hero.el.classList.toggle('yours', yours); dock.el.classList.toggle('yours', yours);
    const i = navSections.indexOf(sec);
    prevBtn.disabled = i < 0;
    nextBtn.disabled = i === navSections.length - 1;
  }
  const secObs = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && activate(e.target)), { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => secObs.observe(s));
  activate(sections[0]);

  const dockEl = $('.dock');
  const dockObs = new IntersectionObserver(([e]) => dockEl.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0));
  dockObs.observe($('.hero-board'));

  /* ================= smooth scroll (Lenis) ================= */
  let lenis = null;
  const offsetTop = t => typeof t === 'number' ? t : t.getBoundingClientRect().top + scrollY - 90;
  const scrollToEl = (target, immediate) => {
    if (lenis) lenis.scrollTo(typeof target === 'number' ? target : offsetTop(target), { duration: 1.4, immediate: !!immediate, force: true });
    else scrollTo({ top: offsetTop(target), behavior: immediate || reduce ? 'auto' : 'smooth' });
  };

  /* ================= king transition (shared) ================= */
  const jump = $('.jump'), jk = $('.jump-k'), jl = $('.jump-l');
  let busy = false;
  const playKing = (label, mid) => {
    if (reduce || busy || !jump.animate) { mid(); return; }
    busy = true;
    jl.textContent = label;
    jump.style.visibility = 'visible';
    const inBg = jump.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out', fill: 'forwards' });
    jk.animate([{ transform: 'scale(.35) rotate(-14deg)', opacity: 0, filter: 'blur(6px)' }, { transform: 'scale(1) rotate(0)', opacity: 1, filter: 'blur(0)' }],
      { duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' });
    jl.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 180, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
    setTimeout(() => {
      mid();
      setTimeout(() => {
        jk.animate([{ transform: 'scale(1)', opacity: 1, filter: 'blur(0)' }, { transform: 'scale(9)', opacity: 0, filter: 'blur(8px)' }],
          { duration: 760, easing: 'cubic-bezier(.7,0,.84,0)', fill: 'forwards' });
        jl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
        const out = jump.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 560, delay: 260, easing: 'ease-in-out', fill: 'forwards' });
        out.onfinish = () => { jump.style.visibility = 'hidden'; inBg.cancel(); busy = false; window.ScrollTrigger && ScrollTrigger.refresh(); };
      }, 140);
    }, 620);
  };
  const jumpTo = target => {
    const sec = typeof target === 'number' ? sections[0] : target;
    const label = sec && sec.dataset.move ? `${sec.dataset.move} · ${sec.dataset.name}` : '';
    playKing(label, () => scrollToEl(target, true));
  };

  /* ================= full-screen views: résumé + blog posts ================= */
  const panels = $$('.resume');
  let openPanel = null, opener = null;
  const clearHash = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {} };
  const show = p => {
    p.hidden = false; openPanel = p; root.classList.add('res-open'); lenis && lenis.stop();
    p.scrollTop = 0;
    [...p.querySelector('.sheet').children, ...$$('.res-sec', p)].forEach((el, i) => el.style.setProperty('--i', Math.min(i, 12)));
    p.classList.remove('open'); void p.offsetWidth; p.classList.add('open');
    $('.res-close', p).focus({ preventScroll: true });
  };
  const hide = () => {
    if (!openPanel) return;
    openPanel.hidden = true; openPanel.classList.remove('open'); openPanel = null;
    root.classList.remove('res-open'); lenis && lenis.start();
    opener && opener.focus && opener.focus({ preventScroll: true });
  };
  const openView = (id, from, instant) => {
    const p = document.getElementById(id);
    if (!p || openPanel === p) return;
    opener = from || document.activeElement;
    if (location.hash !== '#' + id) { try { history.replaceState(null, '', '#' + id); } catch (_) {} }
    const go = () => { if (openPanel) { openPanel.hidden = true; openPanel.classList.remove('open'); } show(p); };
    instant ? go() : playKing(p.dataset.label || '', go);
  };
  const closeView = () => {
    if (!openPanel) return;
    clearHash();
    playKing(`${current.dataset.move} · ${current.dataset.name}`, hide);
  };
  panels.forEach(p => $('.res-close', p).addEventListener('click', closeView));
  addEventListener('keydown', e => {
    if (!openPanel) return;
    if (e.key === 'Escape') closeView();
    if (e.key === 'Tab') {
      const f = $$('a[href],button', openPanel).filter(x => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  const isPanel = id => panels.some(p => p.id === id);
  addEventListener('hashchange', () => { const id = location.hash.slice(1); isPanel(id) ? openView(id) : hide(); });
  if (isPanel(location.hash.slice(1))) openView(location.hash.slice(1), null, true);

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1);
    if (isPanel(id)) { e.preventDefault(); openView(id, a); return; }
    if (a.closest('.resume')) return;
    const t = id === 'top' ? 0 : document.getElementById(id);
    if (t === null) return;
    e.preventDefault();
    jumpTo(t);
    if (t && t.focus) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  }));
  const step = d => {
    const i = navSections.indexOf(current);
    if (i < 0 && d < 0) return;
    if (i === 0 && d < 0) return jumpTo(0);
    const t = navSections[Math.max(0, Math.min(navSections.length - 1, i + d))];
    t && jumpTo(t);
  };
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));

  /* ================= the king rides the scroll bar ================= */
  const rail = $('.progress'), pk = $('.pk');
  let tick = false, lastY = scrollY, lean = 0, leanTimer;
  const onScroll = () => {
    if (tick) return; tick = true;
    requestAnimationFrame(() => {
      const max = root.scrollHeight - innerHeight;
      rail.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
      if (!reduce) {
        const dy = scrollY - lastY;
        lean = Math.max(-28, Math.min(28, dy * 1.4));
        pk.style.setProperty('--lean', `${lean}deg`);
        clearTimeout(leanTimer);
        leanTimer = setTimeout(() => pk.style.setProperty('--lean', '0deg'), 140);
      }
      lastY = scrollY;
      tick = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  addEventListener('resize', onScroll);

  /* ================= text splitting ================= */
  const splitChars = (el, startIndex = 0) => {
    let i = startIndex;
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="wd" aria-hidden="true" style="display:inline-block;white-space:nowrap">${[...w].map(c => `<span class="ch">${c}</span>`).join('')}</span>`).join(' ');
    return $$('.ch', el);
  };
  $$('.title').forEach(t => { t.setAttribute('aria-label', t.textContent.trim()); splitChars(t); });
  $$('h1 .line:not(.dim)').forEach(l => splitChars(l));
  const drop = $('.drop'); splitChars(drop);

  /* ================= counters ================= */
  const countUp = el => {
    const end = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length, suf = el.dataset.suffix || '';
    if (reduce) return;
    const t0 = performance.now(), dur = 1600;
    const f = now => {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = (end * (1 - Math.pow(1 - k, 4))).toFixed(dec) + suf;
      if (k < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  };
  const cObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { $$('[data-count]', e.target).forEach(countUp); cObs.unobserve(e.target); } }), { threshold: .4 });
  $$('.stat').forEach(s => cObs.observe(s));

  /* ================= typing move numbers ================= */
  const typeMove = el => {
    const full = el.dataset.full || el.textContent; el.dataset.full = full;
    if (reduce) return;
    el.textContent = '';
    [...full].forEach((c, i) => setTimeout(() => { el.textContent += c; }, 100 + i * 75));
  };
  const tObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { typeMove(e.target); tObs.unobserve(e.target); } }), { threshold: 1 });
  $$('.sec-head .mv').forEach(m => tObs.observe(m));

  /* ================= blog filters ================= */
  const posts = $$('.post');
  $$('.filters button').forEach(b => b.addEventListener('click', () => {
    $$('.filters button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    const f = b.dataset.f;
    posts.forEach(p => p.classList.toggle('hide', !(f === 'all' || p.dataset.cat === f)));
    if (window.gsap && !reduce) gsap.fromTo(posts.filter(p => !p.classList.contains('hide')), { opacity: 0, y: 20, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', stagger: .07, duration: .6, ease: 'power3.out' });
    window.ScrollTrigger && ScrollTrigger.refresh();
  }));

  /* ================= pointer effects ================= */
  if (fine && !reduce) {
    root.classList.add('has-cursor');
    const cur = $('.cursor'), dot = $('.c-dot'), ring = $('.c-ring'), label = $('.c-label');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px)`; }, { passive: true });
    const loop = () => { rx += (mx - rx) * .16; ry += (my - ry) * .16; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); };
    loop();
    addEventListener('pointerdown', () => cur.classList.add('down'));
    addEventListener('pointerup', () => cur.classList.remove('down'));
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('a,button,[data-cursor]');
      cur.classList.toggle('hover', !!t);
      const l = t && t.dataset.cursor && t.dataset.cursor !== 'top' ? t.dataset.cursor : '';
      cur.classList.toggle('label', !!l); label.textContent = l;
    });
    document.addEventListener('pointerleave', () => cur.style.opacity = 0);
    document.addEventListener('pointerenter', () => cur.style.opacity = 1);

    /* magnetic */
    $$('.mag').forEach(el => {
      const s = el.classList.contains('btn') || el.classList.contains('mail') ? .35 : .25;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * s, y = (e.clientY - r.top - r.height / 2) * s;
        el.style.transition = 'transform .15s ease-out';
        el.style.transform = `translate(${x}px,${y}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transition = 'transform .6s cubic-bezier(.2,.8,.2,1)'; el.style.transform = ''; });
    });

    /* 3D tilt + spotlight */
    $$('.tilt, .spotlight').forEach(el => {
      const tilt = el.classList.contains('tilt'), max = el.closest('.hero') ? 10 : 7;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--x', `${px * 100}%`); el.style.setProperty('--y', `${py * 100}%`);
        if (tilt) { el.style.transition = 'transform .12s ease-out'; el.style.transform = `perspective(900px) rotateX(${(.5 - py) * max}deg) rotateY(${(px - .5) * max}deg)`; }
      });
      el.addEventListener('pointerleave', () => { if (tilt) { el.style.transition = 'transform .8s cubic-bezier(.2,.8,.2,1)'; el.style.transform = ''; } });
    });

    /* hero spotlight + floating pieces parallax */
    const heroEl = $('.hero'), fls = $$('.fl');
    heroEl.addEventListener('pointermove', e => {
      const r = heroEl.getBoundingClientRect();
      heroEl.style.setProperty('--mx', `${e.clientX - r.left}px`); heroEl.style.setProperty('--my', `${e.clientY - r.top}px`);
      const dx = e.clientX / innerWidth - .5, dy = e.clientY / innerHeight - .5;
      fls.forEach(f => { const d = +f.dataset.depth; f.style.translate = `${dx * -60 * d}px ${dy * -40 * d}px`; });
    });

    /* editorial hover reveal */
    const peek = $('.peek'), peekT = $('.peek-t');
    let px = 0, py = 0, qx = 0, qy = 0, on = false;
    $$('.post').forEach(p => {
      p.addEventListener('pointerenter', () => { peekT.textContent = p.dataset.peek; peek.classList.add('on'); on = true; });
      p.addEventListener('pointerleave', () => { peek.classList.remove('on'); on = false; });
    });
    addEventListener('pointermove', e => { px = e.clientX + 28; py = e.clientY - 40; }, { passive: true });
    const ploop = () => { qx += (px - qx) * .14; qy += (py - qy) * .14; if (on) peek.style.left = `${qx}px`, peek.style.top = `${qy}px`; requestAnimationFrame(ploop); };
    ploop();
  }

  /* ================= theme toggle ================= */
  const themeBtn = $('.theme'), tk = $('.tk', themeBtn), metaTheme = $('meta[name="theme-color"]');
  const syncTheme = () => {
    const light = root.dataset.theme === 'light';
    tk.textContent = (light ? '♚' : '♔') + '\uFE0E';
    const label = light ? 'Switch to dark mode' : 'Switch to light mode';
    themeBtn.setAttribute('aria-label', label); themeBtn.title = label;
    metaTheme.setAttribute('content', light ? '#F3ECDF' : '#0C0F0D');
  };
  syncTheme();
  themeBtn.addEventListener('click', e => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (_) {}
      syncTheme();
      themeBtn.classList.remove('theme-x'); void themeBtn.offsetWidth; themeBtn.classList.add('theme-x');
    };
    if (!document.startViewTransition || reduce) return apply();
    const r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
  });

  /* ================= GSAP choreography ================= */
  const init = () => {
    if (!window.gsap || !window.ScrollTrigger) { root.classList.add('no-gsap'); return; }
    gsap.registerPlugin(ScrollTrigger);
    if (reduce) { gsap.set('.reveal,.blur-in', { clearProps: 'all' }); return; }

    if (window.Lenis) {
      lenis = new Lenis({ lerp: .09, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    // hero intro
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.nav', { y: -80, opacity: 0, duration: 1.2 })
      .from('.hello', { y: 20, opacity: 0, duration: 1 }, '<.1')
      .from('h1 .ch', { yPercent: 115, rotate: 8, duration: 1.2, stagger: .018 }, '<.1')
      .from('h1 .dim', { yPercent: 110, opacity: 0, duration: 1.2 }, '-=.9')
      .to('.blur-in', { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2, stagger: .12 }, '-=.8')
      .from('.board-frame', { opacity: 0, scale: .85, rotateX: 25, rotateY: -15, duration: 1.6 }, .2)
      .from('.fl', { opacity: 0, scale: .4, duration: 1.8, stagger: .12 }, .3)
      .from('.scroll-hint', { opacity: 0, duration: 1 }, '-=.6');

    // hero exit parallax
    gsap.to('.hero-copy', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.board-frame', { rotateX: 18, scale: .92, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    $$('.fl').forEach(f => gsap.to(f, { y: -260 * f.dataset.depth, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } }));

    // marquee reacts to scroll velocity
    const skew = gsap.quickTo('.mq-track', 'skewX', { duration: .5, ease: 'power3' });
    ScrollTrigger.create({ onUpdate: s => skew(gsap.utils.clamp(-12, 12, s.getVelocity() / -250)) });

    // kinetic section titles
    $$('.title').forEach(t => gsap.from($$('.ch', t), {
      yPercent: 110, opacity: 0, rotate: 6, duration: 1.1, ease: 'expo.out', stagger: .03,
      scrollTrigger: { trigger: t, start: 'top 88%' }
    }));
    $$('.title').forEach(t => { t.style.overflow = 'hidden'; t.style.paddingBottom = '.06em'; });

    // blur-to-focus reveals
    ScrollTrigger.batch('.reveal', {
      start: 'top 90%', once: true,
      onEnter: b => gsap.to(b, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2, ease: 'expo.out', stagger: .1 })
    });

    // image mask reveal
    $$('.mask').forEach(m => gsap.to(m, { clipPath: 'inset(0% 0 0 0 round 14px)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: m, start: 'top 88%' } }));
    $$('.art span').forEach(s => gsap.from(s, { scale: 1.6, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 88%' } }));

    // interests glyph parallax
    $$('.int .glyph').forEach(g => gsap.fromTo(g, { yPercent: 25 }, { yPercent: -25, ease: 'none', scrollTrigger: { trigger: g.parentElement, scrub: true } }));

    // contact: pieces drop
    gsap.from($$('.ch', drop), {
      yPercent: -160, opacity: 0, rotate: () => gsap.utils.random(-25, 25), duration: 1.1, ease: 'back.out(1.8)', stagger: .05,
      scrollTrigger: { trigger: drop, start: 'top 85%' }
    });

    addEventListener('load', () => ScrollTrigger.refresh());
  };
  if (document.readyState === 'complete' || window.gsap) init();
  else addEventListener('load', init, { once: true });
})();
