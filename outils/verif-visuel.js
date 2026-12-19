// Vérification visuelle : captures PC + mobiles et détection de débordement horizontal.
// Installation (une fois) : npm install && npx playwright install chromium
// Usage : npm run verif  (ou node outils/verif-visuel.js [dossier-de-sortie])
const { chromium, devices } = require('playwright');
const path = require('path');
const out = process.argv[2] || path.join(require('os').tmpdir(), 'verif-visuel');
require('fs').mkdirSync(out, { recursive: true });
const page = 'file://' + path.resolve(__dirname, '..', 'index.html');
// [nom, options Playwright, texte agrandi (réglage d'accessibilité Android/iOS)]
const cibles = [
  ['pc', { viewport: { width: 1440, height: 900 } }],
  ['tablette', { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }],
  ['pixel-7-412', devices['Pixel 7']],
  ['galaxy-s8-360', devices['Galaxy S8']],
  ['iphone-se-320', devices['iPhone SE']],
  ['iphone-12-390', devices['iPhone 12']],
  ['iphone-max-430', devices['iPhone 14 Pro Max']],
  ['pixel-7-texte-130', devices['Pixel 7'], 1.3],
  ['iphone-12-paysage', devices['iPhone 12 landscape']],
  ['pc-etroit-880', { viewport: { width: 880, height: 900 } }],
];
const sections = ['philosophie', 'menu', 'galerie', 'chef', 'reserver'];
(async () => {
  const b = await chromium.launch();
  let echec = false;
  for (const [nom, opts, zoomTexte] of cibles) {
    const ctx = await b.newContext(opts), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const debordes = new Set();
    // Éléments qui dépassent le bord de l'écran sans être dans un conteneur qui les coupe volontairement
    const verifier = async () => (await p.evaluate(() => {
      const W = document.documentElement.clientWidth, res = [];
      const coupe = el => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o !== 'visible') return true; } return false; };
      for (const el of document.body.querySelectorAll('*')) {
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        if (!r.width || cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[hidden],.loader,.cursor,.cursor-ring')) continue;
        if ((r.right > W + 1 || r.left < -1) && !coupe(el)) res.push((el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '')));
      }
      // Texte qui déborde de son propre bouton ou onglet
      for (const el of document.querySelectorAll('button, .btn, .tab')) if (el.offsetWidth && el.scrollWidth > el.clientWidth + 1) res.push('texte coupé dans ' + (el.textContent.trim() || el.className));
      return res;
    })).forEach(x => debordes.add(x));
    await p.goto(page);
    if (zoomTexte) await p.addStyleTag({ content: `html{font-size:${zoomTexte * 100}%!important}` });
    await p.waitForTimeout(4500);
    await p.screenshot({ path: `${out}/${nom}-hero.png` }); await verifier();
    for (const id of sections) {
      await p.evaluate(i => { document.documentElement.style.scrollBehavior = 'auto'; const e = document.getElementById(i); scrollTo(0, e.offsetTop + (i === 'galerie' ? e.offsetHeight * .3 : 0)); }, id);
      await p.waitForTimeout(1200);
      await p.screenshot({ path: `${out}/${nom}-${id}.png` }); await verifier();
    }
    // Menu mobile : doit s'ouvrir quand le bouton est visible
    if (await p.locator('#burger').isVisible()) {
      await p.evaluate(() => scrollTo(0, 0));
      await p.click('#burger'); await p.waitForTimeout(900);
      await p.screenshot({ path: `${out}/${nom}-menu-mobile.png` });
      if (!(await p.locator('#mobileMenu a').first().isVisible())) errs.push('menu mobile ne s\'ouvre pas');
      await p.click('#mobileMenu a[href="#chef"]'); await p.waitForTimeout(1500);
      if (await p.locator('#mobileMenu').isVisible()) errs.push('menu mobile ne se ferme pas');
    }
    const { w, sw } = await p.evaluate(() => ({ w: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth }));
    const ok = sw <= w && !errs.length && !debordes.size;
    if (!ok) echec = true;
    console.log(`${ok ? 'OK ' : 'ÉCHEC'} ${nom} : largeur ${w}, contenu ${sw}${debordes.size ? ', déborde : ' + [...debordes].join(', ') : ''}${errs.length ? ', erreurs JS : ' + errs.join(' | ') : ''}`);
    await ctx.close();
  }
  await b.close();
  console.log('Captures dans ' + out);
  process.exit(echec ? 1 : 0);
})();
