// Délices d’amour, accueil : on arrive à l’étal, on regarde chaque trompe-l’œil sur son présentoir, on part remplir sa boîte.
// Un seul moyen de commander : tous les boutons ouvrent commander.html. Ici on lit seulement la boîte déjà commencée.
import { $, $$, CLE_PANIER, normaliserPanier, lirePanierStocke, annoncer, suivrePreferenceMouvement, mouvementCalme } from './app-coquille.js';
import { lettres } from './lettrage.js';

const html = document.documentElement;
const { parfums } = JSON.parse($('#donnees').textContent);
const par = new Map(parfums.map((p) => [p.id, p]));
const ids = new Set(par.keys());
const prix = (p) => (p.prix ? `${p.prix} €` : 'prix en message');
const IMPACTS = { fraise: [54, 50], citron: [52, 48], mangue: [40, 62], cacahuete: [66, 48] };
suivrePreferenceMouvement();

/* Un module en panne n’empêche pas les autres de démarrer. */
const module = (nom, f) => { try { f(); } catch (e) { console.error(`[Délices d’amour] « ${nom} » désactivé :`, e); } };

/* ---------- Boîte déjà commencée : on la rappelle, on ne la change pas ici ---------- */
function relire() {
  const n = normaliserPanier(lirePanierStocke().valeur, ids).lignes.reduce((t, l) => t + l.qty, 0);
  for (const x of $$('[data-nb-total]')) { x.hidden = !n; x.textContent = n; }
  for (const x of $$('[data-boite-lien]')) x.textContent = n ? 'Continuer ma boîte' : 'Composer ma boîte';
}
module('boîte', () => { relire(); addEventListener('storage', (e) => { if (e.key === CLE_PANIER) relire(); }); addEventListener('pageshow', (e) => { if (e.persisted) relire(); }); });
module('barre', () => { // toujours là, sauf si un grand bouton de commande est déjà à l’écran
  const vus = new Set(), barre = $('[data-barre]'), io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? vus.add(e.target) : vus.delete(e.target))); barre.toggleAttribute('data-efface', vus.size > 0); });
  $$('.btn--geant, [data-m-lien], .pied').forEach((x) => io.observe(x));
});

/* ---------- En-tête, menu, bouton d’animations ---------- */
const surMouvement = [];
module('en-tête', () => {
  const tete = $('[data-tete]'), menu = $('[data-menu]'), burger = $('[data-burger]'), mvt = $('[data-mouvement]');
  let avant = scrollY;
  const defile = () => {
    const y = scrollY; tete.toggleAttribute('data-colle', y > innerHeight * .8);
    if (Math.abs(y - avant) > 8) { tete.toggleAttribute('data-cache', innerWidth < 960 && y > avant && y > innerHeight * .5 && !menu.hasAttribute('data-ouvert')); avant = y; }
  };
  addEventListener('scroll', defile, { passive: true }); defile();
  const ouvrir = (o) => { menu.toggleAttribute('data-ouvert', o); tete.toggleAttribute('data-menu-ouvert', o); burger.setAttribute('aria-expanded', String(o)); burger.setAttribute('aria-label', o ? 'Fermer le menu' : 'Menu'); document.body.style.overflow = o ? 'hidden' : ''; };
  burger.addEventListener('click', () => ouvrir(!menu.hasAttribute('data-ouvert')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) ouvrir(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.hasAttribute('data-ouvert')) { ouvrir(false); burger.focus(); } });
  tete.addEventListener('focusout', (e) => { if (menu.hasAttribute('data-ouvert') && e.relatedTarget && !tete.contains(e.relatedTarget)) ouvrir(false); });
  matchMedia('(min-width: 960px)').addEventListener('change', () => ouvrir(false));
  const libelle = () => { const c = mouvementCalme(), t = c ? 'Activer les animations' : 'Arrêter les animations'; mvt.setAttribute('aria-label', t); mvt.title = t; mvt.setAttribute('aria-pressed', String(c)); };
  mvt.addEventListener('click', () => {
    const m = mouvementCalme() ? 'on' : 'calme'; html.dataset.motion = m;
    try { localStorage.setItem('delices-animations', m); } catch { /* valable pour cette visite */ }
    libelle(); surMouvement.forEach((f) => f());
  });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { libelle(); surMouvement.forEach((f) => f()); });
  libelle();
});

/* ---------- L’étal : on avance vers le comptoir en défilant ---------- */
const borne = (x) => Math.max(0, Math.min(1, x));
module('étal', () => {
  const lieu = $('[data-lieu]'), vue = $('[data-vue]'), texte = $('[data-lieu-texte]'), action = $('[data-lieu-action]'), feuilles = $('[data-feuilles]'); let prevu = 0;
  const dessiner = () => {
    prevu = 0; const course = lieu.offsetHeight - innerHeight, p = mouvementCalme() ? 0 : borne(scrollY / Math.max(1, course)); if (scrollY > lieu.offsetHeight + 100) return;
    vue.style.transform = `scale(${(1 + p ** 1.35 * 1.25).toFixed(4)})`; feuilles.style.transform = `translate(${(-p * 70).toFixed(1)}%, ${(p * 12).toFixed(1)}%) scale(${(1 + p * .9).toFixed(3)})`;
    texte.style.transform = `translateY(${(-p * 34).toFixed(1)}vh)`; texte.style.opacity = (1 - borne((p - .1) / .4)).toFixed(3);
    action.style.opacity = (1 - borne((p - .45) / .3)).toFixed(3); action.style.visibility = p > .75 ? 'hidden' : '';
  };
  const demander = () => { prevu ||= requestAnimationFrame(dessiner); };
  addEventListener('scroll', demander, { passive: true }); addEventListener('resize', demander); surMouvement.push(demander); dessiner();
  const entrer = () => { if (mouvementCalme() || scrollY > 40) return;
    $$('.l', texte).forEach((l, k) => l.animate([{ opacity: 0, transform: 'translateY(.6em) scale(.5)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 80 + k * 18, fill: 'backwards', easing: 'cubic-bezier(.34,1.56,.64,1)' }));
    $('.btn', action).animate([{ transform: 'translateY(140%)' }, { transform: 'none' }], { duration: 700, delay: 420, fill: 'backwards', easing: 'cubic-bezier(.34,1.4,.64,1)' }); };
  if (html.dataset.arrivee) addEventListener('arrivee:page', entrer, { once: true }); else entrer();
});

/* ---------- Le présentoir : un trompe-l’œil à la fois, il se pose, on le touche, il s’ouvre ---------- */
module('présentoir', () => {
  const h = $('[data-manege]'), m = (n) => $(`[data-m-${n}]`, h), btn = m('fruit'), ferme = m('ferme'), ouvert = m('ouvert'), eclats = m('eclats'), mot = m('mot'), rang = m('rang'), minis = $$('[data-choix]', rang);
  let i = 0, tour = 0, minuterie = 0, visible = false, anims = [];
  const src = (id, e) => `assets/img/fruits/${id}-${e}.webp`;
  const anime = (el, k, o) => { const a = el.animate(k, { fill: 'backwards', ...o }); anims.push(a); return a; };
  const stop = () => { anims.forEach((a) => a.cancel()); anims = []; eclats.replaceChildren(); };
  const etat = (e) => { h.dataset.etat = e; btn.setAttribute('aria-label', `${e === 'ouvert' ? 'Refermer' : 'Casser la coque'} : ${parfums[i].nom}`); };
  /* Éclats : rayons irréguliers autour du point d’impact, découpés dans la vraie photo de la coque, tranche crème dessous. */
  function polygones([cx, cy]) {
    const n = 7, r = (a, b) => a + Math.random() * (b - a), int = [], ext = [];
    for (let k = 0; k < n; k++) { const a = (k + r(-.25, .25)) / n * 2 * Math.PI; int.push([cx + Math.cos(a) * r(8, 13), cy + Math.sin(a) * r(8, 13), a]); ext.push([cx + Math.cos(a) * r(21, 30), cy + Math.sin(a) * r(21, 30)]); }
    const out = [];
    for (let k = 0; k < n; k++) { const s = (k + 1) % n; out.push([[cx, cy], int[k], int[s]], [int[k], ext[k], ext[s], int[s]]); }
    return out;
  }
  function casser() {
    clearTimeout(minuterie); stop(); const p = parfums[i], impact = IMPACTS[p.id] || [52, 54]; etat('ouvert'); if (mouvementCalme()) return;
    const [cx, cy] = impact, H = btn.offsetHeight, fr = document.createDocumentFragment();
    const liste = polygones(impact).map((poly) => {
      const e = document.createElement('span'), clip = `polygon(${poly.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(',')})`, mx = poly.reduce((s, q) => s + q[0], 0) / poly.length, my = poly.reduce((s, q) => s + q[1], 0) / poly.length;
      e.className = 'eclat'; e.style.transformOrigin = `${mx}% ${my}%`; e.innerHTML = `<i style="clip-path:${clip}"></i><img src="${ferme.src}" alt="" style="clip-path:${clip}">`; fr.append(e); return { e, dx: (mx - cx) / 100, dy: (my - cy) / 100 };
    });
    eclats.append(fr);
    liste.forEach(({ e, dx, dy }) => {
      const v = 2.2 + Math.random() * 2.2, x = dx * H * v, y = dy * H * v, rot = (Math.random() - .5) * 420;
      anime(e, [{ transform: 'none', opacity: 1, easing: 'cubic-bezier(.1,.8,.3,1)' }, { transform: `translate(${x * .75}px, ${y * .75 - H * .2}px) rotate(${rot * .5}deg)`, opacity: 1, offset: .38, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${x * 1.2}px, ${y + H * .9}px) rotate(${rot}deg)`, opacity: 0 }], { duration: 950 + Math.random() * 250, fill: 'both' }).finished.then(() => e.remove(), () => {});
    });
    anime(btn, [{ scale: '1' }, { scale: '.94 .9', offset: .14 }, { scale: '1.07', offset: .42 }, { scale: '1' }], { duration: 560, easing: 'ease-out' });
  }
  const prevoir = (ms) => { clearTimeout(minuterie); if (visible && !mouvementCalme() && !document.hidden && h.dataset.etat === 'ferme') minuterie = setTimeout(casser, ms); };
  function ecrire(p) {
    m('nom').textContent = p.nom; m('prix').textContent = prix(p); m('prix').toggleAttribute('data-message', !p.prix); m('compo').textContent = p.composition; m('noix').hidden = !p.noix;
    m('neuf').hidden = !p.neuf; m('neuf').textContent = p.neuf || ''; m('lien').href = `commander.html?avec=${p.id}`; m('recette').dataset.fiche = p.id; m('recette').textContent = p.humaine || p.dedans.length ? 'Voir l’intérieur' : 'En savoir plus';
    mot.innerHTML = lettres(p.mot, 1); mot.style.setProperty('--n', p.mot.length + .4); h.style.setProperty('--fond', p.fond); h.style.setProperty('--encre', p.encre);
    minis.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    const b = minis[i]; rang.scrollTo({ left: b.offsetLeft - (rang.clientWidth - b.offsetWidth) / 2, behavior: mouvementCalme() ? 'auto' : 'smooth' });
  }
  async function aller(k, sens) {
    const n = (k + parfums.length) % parfums.length; if (n === i) return; clearTimeout(minuterie); sens ||= n > i ? 1 : -1; const moi = ++tour, p = parfums[n];
    const calme = mouvementCalme(), neuf = new Image(); neuf.src = src(p.id, 'ferme'); stop();
    const part = calme ? null : anime(btn, [{ transform: 'none' }, { transform: `translateX(${-sens * innerWidth * .8}px) rotate(${-sens * 70}deg)` }], { duration: 260, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' }).finished.catch(() => {});
    i = n; ecrire(p); await Promise.all([part, neuf.decode().catch(() => {})]); if (moi !== tour) return; stop();
    ferme.src = neuf.src; ouvert.src = src(p.id, 'ouvert'); etat('ferme'); new Image().src = src(parfums[(n + sens + parfums.length) % parfums.length].id, 'ferme');
    if (!calme) {
      anime(btn, [{ transform: `translate(${sens * innerWidth * .55}px, -46%) rotate(${sens * 60}deg)`, easing: 'cubic-bezier(.4,0,.8,.7)' }, { transform: 'none', offset: .5 }, { transform: 'translateY(0) scale(1.08,.9)', offset: .62 }, { transform: 'translateY(-4%) scale(.98,1.03)', offset: .8 }, { transform: 'none' }], { duration: 620 });
      $$('.l', mot).forEach((l, x) => anime(l, [{ opacity: 0, transform: 'translateY(.5em) scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: x * 24, easing: 'cubic-bezier(.34,1.56,.64,1)' }));
    }
    annoncer(`${p.nom}, ${prix(p)}`); prevoir(1250);
  }
  btn.addEventListener('click', () => { if (glisse) return; clearTimeout(minuterie); if (h.dataset.etat === 'ouvert') { stop(); etat('ferme'); } else casser(); });
  $$('[data-m-aller]', h).forEach((b) => b.addEventListener('click', () => aller(i + Number(b.dataset.mAller), Number(b.dataset.mAller))));
  minis.forEach((b) => b.addEventListener('click', () => aller(Number(b.dataset.choix))));
  const plan = $('.manege__plan', h); let x0 = null, glisse = false;
  plan.addEventListener('dragstart', (e) => e.preventDefault());
  plan.addEventListener('pointerdown', (e) => { x0 = e.clientX; glisse = false; });
  addEventListener('pointerup', (e) => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 40) { glisse = true; setTimeout(() => { glisse = false; }, 0); aller(i + (d < 0 ? 1 : -1), d < 0 ? 1 : -1); } });
  addEventListener('pointercancel', () => { x0 = null; });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) prevoir(900); else clearTimeout(minuterie); }, { threshold: .5 }).observe(btn);
  surMouvement.push(stop);
});

/* ---------- Le soir : la boîte se remplit, se referme, vous attend ---------- */
module('soir', () => {
  const s = $('[data-soir]'); let prevu = 0;
  const calculer = () => { prevu = 0; if (mouvementCalme()) { delete s.dataset.joue; s.dataset.pas = 3; return; } s.dataset.joue = ''; const r = s.getBoundingClientRect(), p = borne(-r.top / Math.max(1, r.height - innerHeight)); s.dataset.pas = p < .3 ? 1 : p < .66 ? 2 : 3; };
  const demander = () => { prevu ||= requestAnimationFrame(calculer); };
  addEventListener('scroll', demander, { passive: true }); addEventListener('resize', demander); surMouvement.push(demander); calculer();
});

/* ---------- Bouchées : glisser à la souris, flèches ---------- */
module('bouchées', () => {
  const piste = $('[data-piste]');
  $$('[data-defile]').forEach((b) => b.addEventListener('click', () => piste.scrollBy({ left: Number(b.dataset.defile) * piste.clientWidth * .7, behavior: mouvementCalme() ? 'auto' : 'smooth' })));
  let x0 = null, s0 = 0, bouge = false;
  piste.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) { x0 = e.clientX; s0 = piste.scrollLeft; bouge = false; } });
  addEventListener('pointermove', (e) => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) > 6) { bouge = true; piste.style.scrollSnapType = 'none'; } if (bouge) piste.scrollLeft = s0 - d; });
  addEventListener('pointerup', () => { x0 = null; piste.style.scrollSnapType = ''; });
  piste.addEventListener('click', (e) => { if (bouge) { e.preventDefault(); e.stopPropagation(); bouge = false; } }, true);
  piste.addEventListener('dragstart', (e) => e.preventDefault());
});

/* ---------- Fiche : le grand nom derrière la pièce, une vague de couleur entre deux parfums ---------- */
module('fiche', () => {
  const d = $('[data-fiche-dialog]'), f = (n) => $(`[data-f-${n}]`, d), scene = $('[data-scene]', d), maree = $('[data-fiche-maree]', d);
  let k = 0, retour = null, jeton = 0;
  function remplir(sens = 0) {
    const p = parfums[k], piece = $('img', f('piece')), moi = ++jeton;
    f('nom').textContent = p.nom; f('prix').textContent = prix(p); f('prix').toggleAttribute('data-message', !p.prix); f('compo').textContent = p.composition; f('noix').hidden = !p.noix;
    f('dedans').innerHTML = p.dedans.map(([s, t]) => `<li><img src="${s}" width="320" height="320" alt="" decoding="async"><span>${t}</span></li>`).join('');
    const ph = f('photo'), v = p.humaine || { w: 620, h: 620, src: `assets/img/fruits/${p.id}-ouvert.webp`, alt: `${p.nom} trompe-l’œil ouvert.` }; ph.width = v.w; ph.height = v.h; ph.src = v.src; ph.alt = v.alt; f('defile').scrollTop = 0; f('lien').href = `commander.html?avec=${p.id}`;
    const poser = () => { d.style.setProperty('--fond', p.fond); d.style.setProperty('--encre', p.encre); };
    f('mot').innerHTML = lettres(p.mot, 1); f('mot').style.setProperty('--n', p.mot.length + .4);
    piece.src = `assets/img/fruits/${p.id}-${p.humaine ? 'ouvert' : 'ferme'}.webp`; piece.alt = p.alt;
    for (const el of [maree, f('piece'), f('mot')]) el.getAnimations().forEach((a) => a.cancel());
    if (!sens || mouvementCalme()) { maree.style.visibility = 'hidden'; poser(); return; }
    d.style.setProperty('--encre', p.encre); maree.style.background = p.fond; maree.style.visibility = 'visible';
    const de = sens > 0 ? 130 : -130;
    maree.animate([{ transform: `translateX(${de}%) skewX(${-9 * sens}deg)` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.5,0,.15,1)' }).finished.then(() => { if (moi === jeton) { poser(); maree.style.visibility = 'hidden'; } }, () => {});
    f('piece').animate([{ transform: `translateX(${de}%) rotate(${22 * sens}deg)` }, { transform: `translateX(${-2.5 * sens}%)`, offset: .75 }, { transform: 'none' }], { duration: 820, easing: 'cubic-bezier(.3,.7,.2,1)' });
    f('mot').animate([{ transform: `translateX(${70 * sens}%)`, opacity: 0 }, { transform: 'none', opacity: .92 }], { duration: 700, delay: 110, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  const aller = (s) => { k = (k + s + parfums.length) % parfums.length; remplir(s); annoncer(`${parfums[k].nom}, ${prix(parfums[k])}`); };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-fiche]'); if (!b) return; retour = b; k = parfums.findIndex((p) => p.id === b.dataset.fiche); remplir(); d.showModal(); f('nom').focus({ preventScroll: true }); });
  d.addEventListener('close', () => retour?.focus({ preventScroll: true }));
  f('fermer').addEventListener('click', () => d.close());
  $$('[data-f-aller]', d).forEach((b) => b.addEventListener('click', () => aller(Number(b.dataset.fAller))));
  d.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') aller(1); else if (e.key === 'ArrowLeft') aller(-1); });
  let x0 = null; scene.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); scene.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) aller(e.clientX < x0 ? 1 : -1); x0 = null; }); scene.style.touchAction = 'pan-y';
});
html.dataset.pret = '';
