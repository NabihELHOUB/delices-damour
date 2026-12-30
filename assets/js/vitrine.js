// Délices d’amour, accueil : on arrive à l’étal, on regarde chaque trompe-l’œil sur son présentoir, on part remplir sa boîte.
// Un seul moyen de commander : tous les boutons ouvrent commander.html. Ici on lit seulement la boîte déjà commencée.
import { $, $$, CLE_PANIER, normaliserPanier, lirePanierStocke, annoncer, suivrePreferenceMouvement, mouvementCalme } from './app-coquille.js';
import { lettres } from './lettrage.js';

const html = document.documentElement;
const { parfums } = JSON.parse($('#donnees').textContent);
const par = new Map(parfums.map((p) => [p.id, p]));
const ids = new Set(par.keys());
const lots = new Map(parfums.map((p) => [p.id, p.lot || 1]));
const prix = (p) => (p.prix ? `${p.prix} €` : 'prix en message');
suivrePreferenceMouvement();

/* Un module en panne n’empêche pas les autres de démarrer. */
const module = (nom, f) => { try { f(); } catch (e) { console.error(`[Délices d’amour] « ${nom} » désactivé :`, e); } };

/* ---------- Boîte déjà commencée : on la rappelle, on ne la change pas ici ---------- */
function relire() {
  const n = normaliserPanier(lirePanierStocke().valeur, ids, lots).lignes.reduce((t, l) => t + l.qty, 0);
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
  const h = $('[data-manege]'), m = (n) => $(`[data-m-${n}]`, h), btn = m('fruit'), ferme = m('ferme'), croc = m('croc'), ouvert = m('ouvert'), eclats = m('eclats'), mot = m('mot'), rang = m('rang'), minis = $$('[data-choix]', rang);
  let i = 0, tour = 0, minuterie = 0, visible = false, anims = [];
  const src = (id, e) => `assets/img/fruits/${id}-${e}.webp`;
  const anime = (el, k, o) => { const a = el.animate(k, { fill: 'backwards', ...o }); anims.push(a); return a; };
  const stop = () => { anims.forEach((a) => a.cancel()); anims = []; eclats.replaceChildren(); };
  const etat = (e) => { h.dataset.etat = e; btn.setAttribute('aria-label', `${e === 'ouvert' ? 'Remettre entier' : 'Croquer dedans'} : ${parfums[i].nom}`); };
  /* Un croc, pas du verre : la pièce s’écrase un peu sous la dent, la fine coque de chocolat craquelle, des miettes tombent, puis une deuxième bouchée ouvre le cœur.
     Trois vraies photos superposées (entière, première bouchée, grande bouchée). Les miettes sont découpées dans la photo de la coque et de la mousse. */
  function miettes(n, x, y) {
    const L = btn.offsetWidth;
    for (let k = 0; k < n; k++) {
      const e = document.createElement('span'), t = L * (.012 + Math.random() ** 2 * .024), mousse = k % 3 !== 0, r = () => 35 + Math.random() * 40;
      e.className = 'miette'; e.style.cssText = `left:${x + (Math.random() - .5) * 34}%;top:${y + (Math.random() - .5) * 6}%;width:${t}px;height:${t * (.6 + Math.random() * .5)}px;border-radius:${r()}% ${r()}% ${r()}% ${r()}%;background:url(${mousse ? ouvert.src : ferme.src}) ${mousse ? '50% 34%' : `${40 + Math.random() * 20}% ${45 + Math.random() * 20}%`} / ${L}px`;
      eclats.append(e); const dx = (Math.random() - .35) * L * .3, bas = L * (.45 + Math.random() * .22), h = L * (.02 + Math.random() * .07), rot = (Math.random() - .5) * 260;
      anime(e, [{ transform: 'none', easing: 'cubic-bezier(.2,.7,.5,1)' }, { transform: `translate(${dx * .35}px,${-h}px) rotate(${rot * .3}deg)`, offset: .22, easing: 'cubic-bezier(.5,0,.9,.7)' }, { transform: `translate(${dx}px,${bas}px) rotate(${rot}deg)`, opacity: 1, offset: .86 }, { transform: `translate(${dx * 1.04}px,${bas}px) rotate(${rot}deg)`, opacity: 0 }], { duration: 620 + Math.random() * 380, fill: 'both' }).finished.then(() => e.remove(), () => {});
    }
  }
  const mordre = (force) => anime(btn, [{ transform: 'none' }, { transform: `translate(${-1.6 * force}%,${1.2 * force}%) rotate(${-2.4 * force}deg) scale(${1 + .018 * force},${1 - .035 * force})`, offset: .22, easing: 'cubic-bezier(.3,0,.3,1)' }, { transform: `translate(${1.1 * force}%,0) rotate(${1.5 * force}deg) scale(.995,1.012)`, offset: .55 }, { transform: 'none' }], { duration: 430, easing: 'ease-out' });
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  async function croquer() {
    clearTimeout(minuterie); stop(); const p = parfums[i], moi = tour; if (mouvementCalme()) { etat('ouvert'); return; }
    await Promise.all([croc.decode(), ouvert.decode()]).catch(() => {}); if (moi !== tour) return;
    if (p.croc) { etat('croc'); mordre(1); miettes(7, 50, 64); await attendre(620); if (moi !== tour || h.dataset.etat !== 'croc') return; }
    etat('ouvert'); mordre(1.7); miettes(12, 50, 74);
  }
  const prevoir = (ms) => { clearTimeout(minuterie); if (visible && !mouvementCalme() && !document.hidden && h.dataset.etat === 'ferme') minuterie = setTimeout(croquer, ms); };
  function ecrire(p) {
    m('nom').textContent = p.nom; m('prix').textContent = prix(p); m('prix').toggleAttribute('data-message', !p.prix); m('compo').textContent = p.composition; m('noix').hidden = !p.noix;
    m('neuf').hidden = !p.neuf; m('neuf').textContent = p.lot > 1 ? `Vendues par ${p.lot}` : p.neuf || ''; m('lien').href = `commander.html?avec=${p.id}`; m('lien').textContent = p.lot > 1 ? `En mettre ${p.lot} dans ma boîte` : 'Le mettre dans ma boîte'; m('recette').dataset.fiche = p.id; m('recette').textContent = p.humaine || p.dedans.length ? 'Voir l’intérieur' : 'En savoir plus';
    mot.innerHTML = lettres(p.mot, 1); mot.style.setProperty('--n', p.mot.length + .4); h.style.setProperty('--fond', p.fond); h.style.setProperty('--encre', p.encre);
    minis.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    const b = minis[i]; rang.scrollTo({ left: b.offsetLeft - (rang.clientWidth - b.offsetWidth) / 2, behavior: mouvementCalme() ? 'auto' : 'smooth' });
  }
  async function aller(k, sens) {
    const n = (k + parfums.length) % parfums.length; if (n === i) return; clearTimeout(minuterie); sens ||= n > i ? 1 : -1; const moi = ++tour, p = parfums[n];
    const calme = mouvementCalme(), neuf = new Image(); neuf.src = src(p.id, 'ferme'); stop();
    const part = calme ? null : anime(btn, [{ transform: 'none' }, { transform: `translateX(${-sens * innerWidth * .8}px) rotate(${-sens * 70}deg)` }], { duration: 260, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' }).finished.catch(() => {});
    i = n; ecrire(p); await Promise.all([part, neuf.decode().catch(() => {})]); if (moi !== tour) return; stop();
    ferme.src = neuf.src; ouvert.src = src(p.id, p.croc ? 'croc2' : 'ouvert'); croc.src = src(p.id, p.croc ? 'croc1' : 'ferme'); etat('ferme'); new Image().src = src(parfums[(n + sens + parfums.length) % parfums.length].id, 'ferme');
    if (!calme) {
      anime(btn, [{ transform: `translate(${sens * innerWidth * .55}px, -46%) rotate(${sens * 60}deg)`, easing: 'cubic-bezier(.4,0,.8,.7)' }, { transform: 'none', offset: .5 }, { transform: 'translateY(0) scale(1.08,.9)', offset: .62 }, { transform: 'translateY(-4%) scale(.98,1.03)', offset: .8 }, { transform: 'none' }], { duration: 620 });
      $$('.l', mot).forEach((l, x) => anime(l, [{ opacity: 0, transform: 'translateY(.5em) scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: x * 24, easing: 'cubic-bezier(.34,1.56,.64,1)' }));
    }
    annoncer(`${p.nom}, ${prix(p)}${p.lot > 1 ? `, par ${p.lot}` : ''}`); prevoir(1250);
  }
  btn.addEventListener('click', () => { if (glisse) return; clearTimeout(minuterie); if (h.dataset.etat === 'ouvert') { stop(); etat('ferme'); } else if (h.dataset.etat === 'ferme') croquer(); });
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
    const ph = f('photo'), v = p.humaine || { w: 620, h: 620, src: `assets/img/fruits/${p.id}-croc2.webp`, alt: `${p.nom} trompe-l’œil ouvert.` }; ph.width = v.w; ph.height = v.h; ph.src = v.src; ph.alt = v.alt; f('defile').scrollTop = 0; f('lien').href = `commander.html?avec=${p.id}`;
    const poser = () => { d.style.setProperty('--fond', p.fond); d.style.setProperty('--encre', p.encre); };
    f('mot').innerHTML = lettres(p.mot, 1); f('mot').style.setProperty('--n', p.mot.length + .4);
    piece.src = `assets/img/fruits/${p.id}-${p.humaine ? 'croc2' : 'ferme'}.webp`; piece.alt = p.alt;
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
/* Une offre terminée disparaît toute seule, même si la page n’a pas été refaite. */
module('actualités', () => { const j = new Date().toLocaleDateString('sv-SE'); $$('[data-fin]').forEach((x) => { if (x.dataset.fin < j) x.remove(); }); });
html.dataset.pret = '';
