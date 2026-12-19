(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Loader + titre lettre par lettre ---------- */
  document.documentElement.classList.add('loading');
  $$('.split').forEach(el => {
    el.innerHTML = [...el.textContent].map((c, i) =>
      `<span class="ch" style="transition-delay:${0.25 + i * 0.06}s">${c}</span>`).join('');
  });
  const start = () => {
    $('#loader').classList.add('done');
    document.documentElement.classList.remove('loading');
    document.body.classList.add('ready');
    $$('.hero .reveal').forEach((el, i) => setTimeout(() => el.classList.add('in'), 700 + i * 150));
  };
  window.addEventListener('load', () => setTimeout(start, reduce ? 0 : 1700));

  /* ---------- Curseur ---------- */
  if (fine) {
    const dot = $('#cursor'), ring = $('#cursorRing');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('mousemove', e => { document.body.classList.add('moved'); mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`; });
    (function loop() {
      rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
      ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
      requestAnimationFrame(loop);
    })();
    document.addEventListener('mouseover', e => ring.classList.toggle('hover', !!e.target.closest('[data-hover], a, button, input')));
  }

  /* ---------- Nav ---------- */
  /* ---------- Menu mobile ---------- */
  const burger = $('#burger'), mm = $('#mobileMenu'), root = document.documentElement, main = $('main'), footer = $('footer');
  const onMQ = (mq, f) => mq.addEventListener ? mq.addEventListener('change', f) : mq.addListener(f);
  let menuOpen = false, hideT;
  const setMenu = (open, focusBurger) => {
    if (open === menuOpen) return;
    menuOpen = open;
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    [main, footer].forEach(el => { el.inert = open; open ? el.setAttribute('aria-hidden', 'true') : el.removeAttribute('aria-hidden'); });
    clearTimeout(hideT);
    if (open) {
      mm.hidden = false;
      requestAnimationFrame(() => { if (menuOpen) { mm.classList.add('open'); $('a', mm).focus({ preventScroll: true }); } });
    } else {
      mm.classList.remove('open');
      hideT = setTimeout(() => { if (!menuOpen) mm.hidden = true; }, 450);
      if (focusBurger) burger.focus();
    }
  };
  burger.addEventListener('click', () => setMenu(!menuOpen));
  document.addEventListener('click', e => { if (menuOpen && e.target.closest('a[href^="#"]')) setMenu(false); });
  addEventListener('keydown', e => {
    if (!menuOpen) return;
    if (e.key === 'Escape') return setMenu(false, true);
    if (e.key === 'Tab') {
      // Garder le focus dans le menu (liens, son) et le bouton de fermeture
      const f = [burger, ...$$('a, button', mm)];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      else if (i === -1) { e.preventDefault(); f[0].focus(); }
    }
  });
  onMQ(matchMedia('(min-width: 901px)'), e => { if (e.matches) setMenu(false); });

  const nav = $('#nav');
  const onScrollNav = () => nav.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', onScrollNav, { passive: true }); onScrollNav();

  /* ---------- Révélations + compteurs ---------- */
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    const num = en.target.querySelector?.('[data-count]');
    if (num) countUp(num);
    io.unobserve(en.target);
  }), { threshold: 0.15 });
  $$('.reveal').forEach(el => { if (!el.closest('.hero')) io.observe(el); });
  function countUp(el) {
    const to = +el.dataset.count, t0 = performance.now(), d = 1800;
    const step = t => { const p = Math.min(1, (t - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---------- Braises (hero) ---------- */
  const ec = $('#embers'), ex = ec.getContext('2d');
  let W, H, DPR = Math.min(devicePixelRatio || 1, 2), embers = [], mouse = { x: -999, y: -999 };
  function size() { W = ec.clientWidth; H = ec.clientHeight; ec.width = W * DPR; ec.height = H * DPR; ex.setTransform(DPR, 0, 0, DPR, 0, 0); }
  size(); addEventListener('resize', size);
  const spawn = (init) => ({
    x: Math.random() * W, y: init ? Math.random() * H : H + 10,
    r: Math.random() * 2.2 + 0.4, vy: -(Math.random() * 0.9 + 0.3), vx: 0,
    ph: Math.random() * Math.PI * 2, life: 1, hue: 20 + Math.random() * 25
  });
  const N = innerWidth < 700 ? 70 : 160;
  for (let i = 0; i < N; i++) embers.push(spawn(true));
  ec.parentElement.addEventListener('mousemove', e => { const b = ec.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; });
  ec.parentElement.addEventListener('mouseleave', () => { mouse.x = mouse.y = -999; });
  let heroVisible = true;
  new IntersectionObserver(([e]) => heroVisible = e.isIntersecting).observe(ec);
  function drawEmbers(t) {
    if (heroVisible) {
      ex.clearRect(0, 0, W, H);
      ex.globalCompositeOperation = 'lighter';
      for (const p of embers) {
        p.ph += 0.02;
        p.vx = Math.sin(p.ph + p.y * 0.01) * 0.4;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 14000) { const f = (14000 - d2) / 14000; p.x += dx * f * 0.06; p.y += dy * f * 0.06; }
        p.x += p.vx; p.y += p.vy;
        p.life = Math.min(1, (p.y / H) * 1.4);
        if (p.y < -10 || p.life <= 0.02) Object.assign(p, spawn(false));
        const flick = 0.6 + Math.sin(t * 0.01 + p.ph * 3) * 0.4;
        const a = p.life * flick;
        const g = ex.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
        g.addColorStop(0, `hsla(${p.hue},100%,70%,${a})`);
        g.addColorStop(0.3, `hsla(${p.hue},100%,50%,${a * 0.4})`);
        g.addColorStop(1, 'hsla(20,100%,40%,0)');
        ex.fillStyle = g;
        ex.beginPath(); ex.arc(p.x, p.y, p.r * 6, 0, 7); ex.fill();
      }
      ex.globalCompositeOperation = 'source-over';
    }
    if (!reduce) requestAnimationFrame(drawEmbers);
  }
  requestAnimationFrame(drawEmbers);

  /* ---------- Fumée (réservation) ---------- */
  const sc = $('#smoke'), sx = sc.getContext('2d');
  let SW, SH, puffs = [], smokeVisible = false;
  function ssize() { SW = sc.clientWidth; SH = sc.clientHeight; sc.width = SW; sc.height = SH; }
  ssize(); addEventListener('resize', ssize);
  for (let i = 0; i < 26; i++) puffs.push({ x: Math.random(), y: Math.random(), r: 120 + Math.random() * 220, vx: (Math.random() - .5) * 0.0004, vy: -0.00025 - Math.random() * 0.0004, a: Math.random() * 0.06 + 0.02 });
  new IntersectionObserver(([e]) => smokeVisible = e.isIntersecting).observe(sc);
  function drawSmoke() {
    if (smokeVisible) {
      sx.clearRect(0, 0, SW, SH);
      for (const p of puffs) {
        p.x += p.vx; p.y += p.vy; if (p.y < -0.3) { p.y = 1.3; p.x = Math.random(); }
        const X = p.x * SW, Y = p.y * SH;
        const g = sx.createRadialGradient(X, Y, 0, X, Y, p.r);
        g.addColorStop(0, `rgba(201,164,92,${p.a})`); g.addColorStop(1, 'rgba(201,164,92,0)');
        sx.fillStyle = g; sx.beginPath(); sx.arc(X, Y, p.r, 0, 7); sx.fill();
      }
    }
    if (!reduce) requestAnimationFrame(drawSmoke);
  }
  requestAnimationFrame(drawSmoke);

  /* ---------- Parallaxe des orbes ---------- */
  const orbs = $$('.orb');
  addEventListener('scroll', () => {
    const y = scrollY;
    orbs.forEach(o => o.style.transform = `translateY(${y * +o.dataset.speed}px)`);
  }, { passive: true });

  /* ---------- Menu ---------- */
  const MENUS = {
    degustation: [
      { t: 'Pain de braise', d: 'Beurre cultivé fumé, sel de mer', tag: 'Feu', pal: ['#c98a3d', '#f1dfb7', '#6b3d16'] },
      { t: 'Pétoncle cru', d: 'Pomme verte, huile de livèche', tag: 'Mer', pal: ['#f4e9d8', '#9fc26a', '#3f6b2a'] },
      { t: 'Betterave cendrée', d: 'Chèvre frais, noix grillées', tag: 'Terre', pal: ['#8e1b3a', '#efe8dc', '#c25a7c'] },
      { t: 'Truite fumée au foin', d: 'Crème de raifort, aneth', tag: 'Rivière', pal: ['#ef9a6b', '#f7efe0', '#5f8a3c'] },
      { t: 'Canard de Brome', d: 'Jus d\'érable, céleri-rave braisé', tag: 'Braise', pal: ['#7a2c1a', '#d7a46a', '#3b1a0d'] },
      { t: 'Miel brûlé', d: 'Glace au foin, pollen, sablé', tag: 'Dessert', pal: ['#e0a33f', '#f6e7c1', '#8a4f10'] }
    ],
    vegetal: [
      { t: 'Carotte de sable', d: 'Miso d\'orge, fanes en pesto', tag: 'Racine', pal: ['#e8792a', '#f3e2c6', '#4c7a2e'] },
      { t: 'Chou-fleur rôti', d: 'Beurre noisette, câpres frites', tag: 'Feu', pal: ['#efe2c2', '#b8873e', '#5d4a2a'] },
      { t: 'Champignons sauvages', d: 'Bouillon de cèpes, jaune confit', tag: 'Forêt', pal: ['#6e4a2c', '#e8b84a', '#2d1d12'] },
      { t: 'Courge en croûte de sel', d: 'Ricotta, graines torréfiées', tag: 'Braise', pal: ['#e3902f', '#f6ecd8', '#7a5326'] },
      { t: 'Poire pochée', d: 'Cidre de glace, crème fumée', tag: 'Dessert', pal: ['#d9c27a', '#f7f0de', '#8f6d2b'] }
    ],
    accords: [
      { t: 'Crémant de Loire', d: 'Avec le pétoncle cru', tag: 'Bulles', pal: ['#f3e3a6', '#fff7dc', '#c9a45c'] },
      { t: 'Chenin sec, Anjou', d: 'Avec la truite fumée', tag: 'Blanc', pal: ['#e9cf7d', '#fbf2d5', '#a8873d'] },
      { t: 'Gamay nature', d: 'Avec la betterave cendrée', tag: 'Rouge', pal: ['#8e1b3a', '#c2486a', '#4a0d1e'] },
      { t: 'Syrah, Rhône Nord', d: 'Avec le canard de Brome', tag: 'Rouge', pal: ['#5a0f22', '#9e2b44', '#2a0610'] },
      { t: 'Cidre de glace', d: 'Avec le miel brûlé', tag: 'Doux', pal: ['#e0a33f', '#f7dc93', '#9a5f12'] }
    ]
  };

  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  function plateSVG(item, seed) {
    const r = rnd(seed * 9301 + 49297);
    const [c1, c2, c3] = item.pal;
    const isWine = /Bulles|Blanc|Rouge|Doux/.test(item.tag);
    let food = '';
    if (isWine) {
      food = `
        <ellipse cx="200" cy="300" rx="70" ry="10" fill="rgba(0,0,0,.35)"/>
        <path d="M150 110 h100 c0 70 -20 110 -50 110 s-50 -40 -50 -110z" fill="rgba(255,255,255,.05)" stroke="#ecd29a" stroke-width="1.5"/>
        <path d="M156 160 h88 c-4 40 -20 58 -44 58 s-40 -18 -44 -58z" fill="${c1}"/>
        <path d="M156 160 h88" stroke="${c2}" stroke-width="2"/>
        <line x1="200" y1="220" x2="200" y2="296" stroke="#ecd29a" stroke-width="1.5"/>
        <ellipse cx="200" cy="298" rx="40" ry="5" fill="none" stroke="#ecd29a" stroke-width="1.5"/>
        <path d="M168 120 q4 30 4 50" stroke="rgba(255,255,255,.25)" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      for (let i = 0; i < 7; i++) food += `<circle cx="${175 + r() * 50}" cy="${168 + r() * 40}" r="${1 + r() * 2}" fill="${c2}" opacity=".7"/>`;
    } else {
      const a0 = r() * 360;
      food += `<path d="M120 ${210 + r() * 20} C 160 150, 240 ${170 + r() * 40}, 290 ${190 + r() * 20}" stroke="${c3}" stroke-width="${16 + r() * 10}" stroke-linecap="round" fill="none" opacity=".85" transform="rotate(${a0} 200 200)"/>`;
      const n = 3 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + r(), rad = 30 + r() * 25;
        const x = 200 + Math.cos(ang) * rad, y = 200 + Math.sin(ang) * rad;
        food += `<ellipse cx="${x}" cy="${y}" rx="${22 + r() * 16}" ry="${16 + r() * 12}" fill="${c1}" transform="rotate(${r() * 180} ${x} ${y})"/>`;
        food += `<ellipse cx="${x - 5}" cy="${y - 6}" rx="${8 + r() * 6}" ry="${4 + r() * 3}" fill="rgba(255,255,255,.18)" transform="rotate(${r() * 180} ${x} ${y})"/>`;
      }
      food += `<circle cx="200" cy="200" r="${18 + r() * 8}" fill="${c2}"/>`;
      for (let i = 0; i < 14; i++) {
        const ang = r() * Math.PI * 2, rad = 40 + r() * 60;
        food += `<circle cx="${200 + Math.cos(ang) * rad}" cy="${200 + Math.sin(ang) * rad}" r="${1.5 + r() * 4}" fill="${r() > .5 ? c2 : c3}"/>`;
      }
      for (let i = 0; i < 5; i++) {
        const ang = r() * Math.PI * 2, rad = 20 + r() * 50, x = 200 + Math.cos(ang) * rad, y = 200 + Math.sin(ang) * rad;
        food += `<path d="M${x} ${y} q 8 -14 18 -4 q -8 12 -18 4z" fill="#6f9a3e" transform="rotate(${r() * 360} ${x} ${y})"/>`;
      }
    }
    const plate = isWine
      ? `<circle cx="200" cy="200" r="190" fill="url(#pg)"/><circle cx="200" cy="200" r="190" fill="none" stroke="rgba(201,164,92,.3)"/>`
      : `<circle cx="200" cy="200" r="190" fill="url(#pg)"/>
         <circle cx="200" cy="200" r="186" fill="none" stroke="rgba(201,164,92,.45)" stroke-width="1"/>
         <circle cx="200" cy="200" r="130" fill="url(#pw)"/>
         <circle cx="200" cy="200" r="130" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2"/>`;
    return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="pg" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#2c241c"/><stop offset="1" stop-color="#0f0c09"/></radialGradient>
        <radialGradient id="pw" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#3a3027"/><stop offset="1" stop-color="#1a1510"/></radialGradient>
      </defs>
      ${plate}<g class="food">${food}</g></svg>`;
  }

  const list = $('#menuList'), plate = $('#plate'), cap = $('#plateCaption');
  let current = 'degustation', active = 0, swapT;
  function showPlate(i, instant) {
    const item = MENUS[current][i];
    active = i;
    $$('.menu-item', list).forEach((li, k) => li.classList.toggle('active', k === i));
    const render = () => {
      plate.innerHTML = plateSVG(item, i + current.length * 7);
      cap.textContent = item.t;
      plate.style.transform = `rotate(${(i % 2 ? 1 : -1) * (6 + i * 4)}deg)`;
      requestAnimationFrame(() => plate.classList.remove('swap'));
    };
    clearTimeout(swapT);
    if (instant) return render();
    plate.classList.add('swap');
    swapT = setTimeout(render, 380);
  }
  function renderMenu(key) {
    current = key;
    list.innerHTML = MENUS[key].map((m, i) =>
      `<li class="menu-item" data-i="${i}" data-hover tabindex="0"><span class="n">${String(i + 1).padStart(2, '0')}</span><div><h3>${m.t}</h3><p>${m.d}</p></div><span class="tag">${m.tag}</span></li>`
    ).join('');
    $$('.menu-item', list).forEach((li, i) => {
      setTimeout(() => li.classList.add('show'), 80 * i + 50);
      const go = () => { if (active !== i) showPlate(i); };
      li.addEventListener('mouseenter', go); li.addEventListener('focus', go); li.addEventListener('click', go);
    });
    active = -1; showPlate(0, !plate.innerHTML);
  }
  const tabs = $$('.tab'), ind = $('.tab-indicator');
  function moveInd(t) { ind.style.width = t.offsetWidth + 'px'; ind.style.transform = `translateX(${t.offsetLeft - 6}px)`; }
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => { x.classList.toggle('active', x === t); x.setAttribute('aria-selected', x === t); });
    moveInd(t); renderMenu(t.dataset.tab);
  }));
  renderMenu('degustation');
  const fixInd = () => moveInd($('.tab.active'));
  addEventListener('resize', fixInd); document.fonts?.ready.then(fixInd); setTimeout(fixInd, 300);

  /* ---------- Galerie horizontale ---------- */
  const gal = $('#galerie'), track = $('#galleryTrack'), bar = $('#galleryBar');
  const mobileGal = matchMedia('(max-width: 900px) and (pointer: coarse)');
  track.addEventListener('scroll', () => {
    if (!mobileGal.matches) return;
    const max = track.scrollWidth - track.clientWidth;
    bar.style.width = (max > 0 ? track.scrollLeft / max * 100 : 0) + '%';
  }, { passive: true });
  function onGallery() {
    if (mobileGal.matches) { track.style.transform = ''; return; }
    const b = gal.getBoundingClientRect();
    const total = gal.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -b.top / total));
    const max = track.scrollWidth - innerWidth;
    track.style.transform = `translate3d(${-p * max}px,0,0)`;
    bar.style.width = p * 100 + '%';
  }
  addEventListener('scroll', onGallery, { passive: true }); addEventListener('resize', onGallery); onGallery();

  /* ---------- Carte du chef 3D ---------- */
  const card = $('#tiltCard');
  if (fine) {
    card.addEventListener('mousemove', e => {
      const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      card.style.transform = `perspective(900px) rotateY(${(x - .5) * 14}deg) rotateX(${(.5 - y) * 14}deg)`;
      card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
    });
    card.addEventListener('mouseleave', () => card.style.transform = '');
  }

  /* ---------- Bouton magnétique ---------- */
  if (fine) $$('.btn').forEach(b => {
    b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .25}px)`; });
    b.addEventListener('mouseleave', () => b.style.transform = '');
  });

  /* ---------- Réservation (démo, rien n'est envoyé) ---------- */
  const form = $('#form'), confirmBox = $('#confirm');
  const dateIn = form.elements.date;
  const today = new Date(); today.setDate(today.getDate() + 1);
  dateIn.min = today.toISOString().slice(0, 10);
  $$('.guests', form).forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', g).forEach(x => x.classList.toggle('on', x === b));
  }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const nom = form.elements.nom, ok = nom.value.trim() && dateIn.value;
    nom.classList.toggle('err', !nom.value.trim()); dateIn.classList.toggle('err', !dateIn.value);
    if (!ok) return;
    const g = $('.guests:not(.seat) .on', form).dataset.g, s = $('.seat .on', form).dataset.s;
    const d = new Date(dateIn.value + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    $('#cName').textContent = nom.value.trim();
    $('#cText').textContent = `Votre demande pour ${g} ${g === '1' ? 'personne' : 'personnes'}, le ${d} à ${s}, est bien notée. (Démonstration : rien n'a été envoyé.)`;
    form.hidden = true; confirmBox.hidden = false;
    if (audio.on) audio.chime();
  });
  $('#again').addEventListener('click', () => { form.reset(); confirmBox.hidden = true; form.hidden = false; });

  /* ---------- Ambiance sonore générée (Web Audio) ---------- */
  const audio = { ctx: null, on: false, master: null };
  function buildAudio() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    // Bourdon chaud : accord grave avec léger vibrato
    [55, 82.41, 110, 164.81].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f;
      lfo.frequency.value = 0.07 + i * 0.03; lg.gain.value = 0.04;
      lfo.connect(lg).connect(g.gain);
      g.gain.value = 0.06 / (i + 1);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
      o.connect(lp).connect(g).connect(master); o.start(); lfo.start();
    });
    // Feu : bruit brun filtré + crépitements
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2;
      if (Math.random() < 0.0004) { const amp = Math.random() * 0.9; for (let k = 0; k < 220 && i + k < len; k++) data[i + k] += (Math.random() * 2 - 1) * amp * Math.exp(-k / 30); }
    }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 2400;
    const fg = ctx.createGain(); fg.gain.value = 0.5;
    src.connect(bp).connect(fg).connect(master); src.start();
    audio.ctx = ctx; audio.master = master;
    audio.chime = () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.12;
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 2);
      });
    };
  }
  const sBtns = [$('#soundBtn'), $('#soundBtnMobile')];
  const toggleSound = () => {
    if (!audio.ctx) buildAudio();
    audio.on = !audio.on;
    audio.ctx.resume();
    const t = audio.ctx.currentTime;
    audio.master.gain.cancelScheduledValues(t);
    audio.master.gain.setValueAtTime(audio.master.gain.value, t);
    audio.master.gain.linearRampToValueAtTime(audio.on ? 0.55 : 0, t + 1.2);
    sBtns.forEach(b => {
      b.classList.toggle('on', audio.on);
      b.setAttribute('aria-pressed', audio.on);
      b.setAttribute('aria-label', audio.on ? 'Couper l\'ambiance sonore' : 'Activer l\'ambiance sonore');
    });
  };
  sBtns.forEach(b => b.addEventListener('click', toggleSound));
})();
