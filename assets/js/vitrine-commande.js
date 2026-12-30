// Commander à l’étal (30/12/2026) : une main gantée prend la pièce dans sa cagette et la pose dans la boîte.
// À la 6e pièce : le couvercle tombe, la boîte glisse vers le bas en poussant les boutons, une boîte vide arrive aussitôt.
// Tout est décoratif : le panier de commander.js est la seule vérité ; les gestes sont joués à la suite et rattrapent le panier.
import { $, $$, mouvementCalme } from './app-coquille.js';
import { croquer } from './chargement.js';
const PAR_BOITE = 6, IMG = 'assets/img/etal/';
const CASES = [0, 1, 2, 3, 4, 5].map((k) => [[17.6, 50, 82.4][k % 3], [26, 74][Math.floor(k / 3)]]); // centres des cases, en % de la photo
const PRISE = [18, 35]; // entre le pouce et les doigts, en % de la photo de la main
const DOUX = 'cubic-bezier(.45,0,.25,1)', SORT = 'cubic-bezier(.22,1,.36,1)', REBOND = 'cubic-bezier(.34,1.45,.64,1)';
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const fin = (a) => a.finished.catch(() => {});

export function creerBoites(parId) {
  const rangees = []; // une entrée par pièce, dans l’ordre où elles sont posées
  let vues = 0, tour = 0, occupe = false; const file = [];
  const estLot = (id) => (parId.get(id).lot || 1) === PAR_BOITE; // les barres : 6 d’un coup, dans leur propre boîte
  const creer = (hote) => {
    if (!hote) return null;
    hote.classList.add('boite'); hote.setAttribute('aria-hidden', 'true');
    hote.innerHTML = `<img class="boite__fond" src="${IMG}boite.webp" width="900" height="614" alt="">${CASES.map(([x, y]) => `<img class="boite__piece" style="left:${x}%;top:${y}%" alt="" hidden>`).join('')}<span class="boite__couvercle" hidden><img src="${IMG}couvercle.webp" width="900" height="614" alt=""><img class="boite__sceau" src="assets/img/marque/logo-160.webp" width="160" height="189" alt=""></span>`;
    return { hote, pieces: $$('.boite__piece', hote), couvercle: $('.boite__couvercle', hote) };
  };
  const grande = creer($('[data-ma-boite]')), finale = creer($('[data-boite-finale]'));
  const pretes = $('[data-boites-pretes]'), pied = $('[data-boite-pied]'), texte = $('[data-boite-texte]');

  const poserImage = (im, id) => { if (!id) { im.hidden = true; delete im.dataset.id; return; } if (im.dataset.id !== id) { im.dataset.id = id; im.src = parId.get(id).fruit; } im.hidden = false; };
  const remplir = (v, page, jusque) => v.pieces.forEach((im, k) => { const i = page * PAR_BOITE + k; poserImage(im, i < jusque ? rangees[i] : null); });
  function rendre() {
    const page = Math.floor(vues / PAR_BOITE), reste = PAR_BOITE - vues % PAR_BOITE;
    remplir(grande, page, vues); grande.couvercle.hidden = true;
    while (pretes.children.length > page) pretes.lastElementChild.remove();
    while (pretes.children.length < page) { const n = pretes.children.length + 1, li = document.createElement('li'); li.innerHTML = `<img src="${IMG}couvercle.webp" width="900" height="614" alt="Boîte ${n}, pleine"><span aria-hidden="true">${n}</span>`; pretes.append(li); }
    pretes.hidden = !page;
    texte.textContent = !vues ? 'Votre boîte est vide.' : reste === PAR_BOITE ? `${page > 1 ? `${page} boîtes prêtes` : 'Boîte prête'} ! La suivante est ouverte.` : `${page ? `Boîte ${page + 1} : encore` : 'Encore'} ${reste} place${reste > 1 ? 's' : ''}.`;
  }
  const net = () => { tour++; file.length = 0; vues = rangees.length; rendre(); };

  /* Le panier a changé : pièces en trop retirées par la fin, nouvelles ajoutées à la fin. Renvoie les places neuves. */
  function maj(panier, anime) {
    const voulu = new Map(panier.map((l) => [l.id, l.qty])), neuves = [], compte = new Map(); let retire = false;
    for (const id of rangees) compte.set(id, (compte.get(id) || 0) + 1);
    for (let i = rangees.length - 1; i >= 0; i--) { const id = rangees[i], c = compte.get(id); if (c > (voulu.get(id) || 0)) { rangees.splice(i, 1); compte.set(id, c - 1); retire = true; } }
    for (const [id, q] of voulu) {
      if (estLot(id) && (compte.get(id) || 0) < q && occupe) net(); // un lot s’insère devant la boîte en cours : on finit d’abord les gestes
      for (let c = compte.get(id) || 0; c < q; c++) if (!estLot(id)) neuves.push(rangees.push(id) - 1);
      else { const i = Math.floor(rangees.length / PAR_BOITE) * PAR_BOITE; rangees.splice(i, 0, ...Array(PAR_BOITE).fill(id)); for (let k = 0; k < PAR_BOITE; k++) neuves.push(i + k); c += PAR_BOITE - 1; }
    }
    if (retire) { const libres = rangees.filter((id) => !estLot(id)), plein = Math.floor(libres.length / PAR_BOITE) * PAR_BOITE; rangees.splice(0, rangees.length, ...libres.slice(0, plein), ...rangees.filter(estLot), ...libres.slice(plein)); }
    if (retire || !anime || mouvementCalme()) net();
    return neuves;
  }

  /* ---------- La main ---------- */
  const visible = (e) => { if (!e || !e.getClientRects().length) return false; const r = e.getBoundingClientRect(); return r.bottom > 30 && r.top < innerHeight - 30; };
  const cadre = (r, bas) => ({ l: Math.min(r.width, r.height), x: r.left + r.width / 2, y: bas ? r.bottom - Math.min(r.width, r.height) / 2 : r.top + r.height / 2 });
  function faireMain(src, l) {
    const m = document.createElement('div'); m.className = 'main'; m.setAttribute('aria-hidden', 'true');
    const lm = Math.max(136, Math.min(230, l * 1.75)); // taille de la main : proche de la vraie, jamais minuscule
    m.innerHTML = `<img class="main__piece" src="${src}" style="width:${l}px;height:${l}px" alt=""><span class="main__gant" style="width:${lm}px;left:${-lm * PRISE[0] / 100}px;top:${-lm * PRISE[1] / 100}px"><img src="${IMG}main-ouverte.webp" width="420" height="420" alt=""><img src="${IMG}main-prend.webp" width="420" height="420" alt=""></span>`;
    document.body.append(m);
    const [piece, gant] = m.children, [ouverte, prend] = gant.children; prend.style.visibility = 'hidden';
    return { m, piece, gant, serrer: (o) => { ouverte.style.visibility = o ? 'hidden' : 'visible'; prend.style.visibility = o ? 'visible' : 'hidden'; } };
  }
  const pos = (x, y, r = 0) => `translate(${x}px, ${y}px) rotate(${r}deg)`;
  function atterrir(im, vite) {
    im.animate([{ transform: 'translate(-50%,-50%) scale(1.16,.84)' }, { transform: 'translate(-50%,-50%) scale(.94,1.08)' }, { transform: 'translate(-50%,-50%)' }], { duration: vite ? 180 : 320, easing: 'ease-out' });
    grande.hote.animate([{ transform: 'none' }, { transform: 'translateY(5px) scale(1.012,.985)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' });
    try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(8); } catch { /* sans importance */ }
  }
  async function porter({ id, place, depuis }, vite) {
    const carte = $(`.produit-carte[data-id="${id}"]`), source = $('.produit-carte__img', carte || document), cible = grande.pieces[place % PAR_BOITE];
    const moi = tour, p = parId.get(id); if (!depuis && (!visible(source) || !visible(grande.hote))) return true;
    poserImage(cible, id); const b = cadre(cible.getBoundingClientRect(), false); cible.hidden = true;
    const a = depuis || cadre(source.getBoundingClientRect(), true), k = b.l / a.l, D = vite ? .52 : 1;
    const main = depuis?.main || faireMain(p.fruit, a.l), { m, piece } = main, repos = { x: innerWidth + 60, y: innerHeight * .78 };
    if (!depuis) {
      main.serrer(false); piece.style.visibility = 'hidden';
      // 1. elle arrive ouverte, se referme sur la pièce ; la cagette se regarnit aussitôt
      await fin(m.animate([{ transform: pos(repos.x, repos.y, 16) }, { transform: pos(a.x + 5, a.y - 9, 3), offset: .84 }, { transform: pos(a.x, a.y) }], { duration: 300 * D, easing: DOUX, fill: 'forwards' }));
      main.serrer(true); piece.style.visibility = 'visible';
      source.animate([{ opacity: 0, transform: 'translateY(26%) scale(.7)' }, { opacity: 0, transform: 'translateY(26%) scale(.7)', offset: .35 }, { opacity: 1, transform: 'none' }], { duration: 620, easing: REBOND });
      carte.animate([{ transform: 'none' }, { transform: 'translateY(3px)' }, { transform: 'none' }], { duration: 220 });
      await fin(m.animate([{ transform: pos(a.x, a.y) }, { transform: pos(a.x, a.y - a.l * .2, -4) }], { duration: 120 * D, easing: 'ease-out', fill: 'forwards' }));
    }
    // 2. elle la porte en arc jusqu’au-dessus de sa case : la pièce prend sa taille de boîte en chemin
    const d = depuis ? { x: a.x, y: a.y } : { x: a.x, y: a.y - a.l * .2 }, haut = { x: (d.x + b.x) / 2 + (b.x > d.x ? -14 : 14), y: Math.min(d.y, b.y - b.l * .5) - 34 };
    const t = Math.min(560, 330 + Math.hypot(b.x - d.x, b.y - d.y) * .32) * D;
    piece.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(-50%,-50%) scale(${(k * 1.12).toFixed(3)})` }], { duration: t, easing: 'ease-in-out', fill: 'forwards' });
    main.gant.animate([{ scale: 1 }, { scale: Math.max(.72, Math.min(1, .55 + k * .5)) }], { duration: t, easing: 'ease-in-out', fill: 'forwards' });
    const pts = [0, .25, .5, .75, 1].map((u) => ({ transform: pos((1 - u) ** 2 * d.x + 2 * u * (1 - u) * haut.x + u * u * b.x, (1 - u) ** 2 * d.y + 2 * u * (1 - u) * haut.y + u * u * (b.y - 16), (b.x > d.x ? 5 : -5) * Math.sin(u * Math.PI)) }));
    await fin(m.animate(pts, { duration: t, easing: DOUX, fill: 'forwards' }));
    // 3. elle la pose, s’ouvre, repart
    await fin(m.animate([{ transform: pos(b.x, b.y - 16) }, { transform: pos(b.x, b.y) }], { duration: 90 * D, easing: 'ease-in', fill: 'forwards' }));
    const partir = fin(m.animate([{ transform: pos(b.x, b.y) }, { transform: pos(b.x + 12, b.y - 12, 3), offset: .22 }, { transform: pos(repos.x + 40, repos.y + 40, 18) }], { duration: 380, delay: 40, easing: 'ease-in', fill: 'forwards' })).then(() => m.remove());
    main.serrer(false); piece.style.visibility = 'hidden';
    if (moi !== tour) return false;
    poserImage(cible, id); atterrir(cible, vite); if (vite) await pause(40); else await Promise.race([partir, pause(110)]);
    return moi === tour;
  }

  /* 6e pièce : couvercle, sceau, la boîte pousse tout vers le bas, la suivante tombe déjà. */
  async function changerDeBoite(vite) {
    const moi = tour, D = vite ? .6 : 1; grande.couvercle.hidden = false;
    const sceau = $('.boite__sceau', grande.couvercle);
    sceau.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(2.1) rotate(-24deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-6deg)' }], { duration: 240 * D, delay: 330 * D, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'backwards' });
    await fin(grande.couvercle.animate([{ transform: 'translateY(-95%) rotate(-10deg) scale(1.14)', opacity: 0 }, { transform: 'translateY(-60%) rotate(-7deg) scale(1.12)', opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 400 * D, easing: 'cubic-bezier(.5,0,.6,1)' }));
    grande.hote.animate([{ scale: '1' }, { scale: '1.035 .95' }, { scale: '1' }], { duration: 260 }); await pause(430 * D); if (moi !== tour) return;
    const r = grande.hote.getBoundingClientRect(), c = grande.hote.cloneNode(true); c.classList.add('boite--part'); Object.assign(c.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` }); document.body.append(c);
    rendre(); const li = pretes.lastElementChild, h = pretes.offsetHeight, rl = li.getBoundingClientRect(), k = rl.width / r.width;
    li.style.visibility = 'hidden'; const autres = pretes.children.length > 1;
    if (!autres) pretes.animate([{ height: 0, marginTop: 0 }, { height: `${h}px` }], { duration: 420, easing: SORT });
    const bas = Math.min(r.height * .75, innerHeight - r.top - r.height * .55); // elle descend sur les boutons et les pousse
    pied.animate([{ transform: 'none' }, { transform: `translateY(${bas * .9}px)`, opacity: .25, offset: .42, easing: SORT }, { transform: 'none', opacity: 1 }], { duration: 860 * D, easing: DOUX });
    grande.hote.animate([{ transform: 'translateY(-190%) rotate(-6deg)', opacity: 0 }, { transform: 'translateY(-120%) rotate(-5deg)', opacity: 1, offset: .2 }, { transform: 'translateY(0) scale(1.03,.95)', offset: .72 }, { transform: 'none' }], { duration: 620 * D, delay: 210 * D, fill: 'backwards', easing: 'cubic-bezier(.4,0,.5,1)' });
    fin(c.animate([{ transform: 'none' }, { transform: `translateY(${bas}px)`, offset: .45, easing: DOUX }, { transform: `translate(${rl.left - r.left}px, ${pretes.lastElementChild.getBoundingClientRect().top - r.top}px) scale(${k})` }], { duration: 860 * D, easing: DOUX, fill: 'forwards' })).then(() => { c.remove(); li.style.visibility = ''; li.animate([{ scale: 1.25 }, { scale: 1 }], { duration: 260, easing: REBOND }); });
    await pause(vite ? 380 : 640);
  }

  /* Un lot de 6 : la boîte commencée s’écarte, une vide arrive, la main pose la première, les autres suivent en rang ; elle part fermée, l’autre revient. */
  async function poserLot(j) {
    const moi = tour, garde = vues % PAR_BOITE; if (!visible(grande.hote)) { vues += PAR_BOITE; rendre(); return; }
    const h = grande.hote;
    if (garde) await fin(h.animate([{ transform: 'none' }, { transform: 'translateX(-120%) rotate(-7deg)' }], { duration: 240, easing: 'ease-in' }));
    if (moi !== tour) return; for (const im of grande.pieces) poserImage(im, null); texte.textContent = `${PAR_BOITE} d’un coup : une boîte rien que pour elles.`;
    if (garde) h.animate([{ transform: 'translateY(-130%) rotate(5deg)' }, { transform: 'translateY(0) scale(1.03,.95)', offset: .75 }, { transform: 'none' }], { duration: 340, easing: 'ease-in' });
    if (!await porter({ ...j, place: 0 }, true).catch(() => true) || moi !== tour) return;
    poserImage(grande.pieces[0], j.id);
    for (let k = 1; k < PAR_BOITE; k++) { const im = grande.pieces[k]; poserImage(im, j.id); im.animate([{ transform: 'translate(-50%,-190%) rotate(-14deg) scale(1.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.14,.86)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-50%)' }], { duration: 300, easing: 'ease-in' }); await pause(95); if (moi !== tour) return; }
    await pause(260); if (moi !== tour) return;
    vues += PAR_BOITE; await changerDeBoite(false).catch(() => {}); if (moi === tour) rendre();
  }

  async function suite() {
    if (occupe) return; occupe = true;
    while (file.length) {
      const j = file.shift(), vite = file.length > 0; j.depuis?.main && (j.depuis.main.pris = true);
      if (j.lot) { await poserLot(j); continue; }
      const moi = tour, ok = await porter(j, vite).catch(() => true); if (moi !== tour || !ok) continue;
      vues++; if (vues % PAR_BOITE === 0) { poserImage(grande.pieces[PAR_BOITE - 1], j.id); if (visible(grande.hote)) await changerDeBoite(file.length > 0).catch(() => {}); if (moi === tour) rendre(); } else rendre();
    }
    occupe = false;
  }
  /* Appelé juste après maj() pour les ajouts faits par le visiteur. */
  function poser(id, places, depuis) {
    if (mouvementCalme()) { net(); depuis?.main?.m.remove(); return; }
    if (estLot(id)) for (let i = 0; i < places.length; i += PAR_BOITE) file.push({ id, lot: true, depuis: i ? null : depuis });
    else places.forEach((place, i) => file.push({ id, place, depuis: i ? null : depuis }));
    suite();
  }

  /* Glisser à la souris : la main tient la pièce, on lâche sur la boîte. */
  function glisser(grille, ajouter) {
    let g = null, avale = false;
    grille.addEventListener('dragstart', (e) => e.preventDefault());
    grille.addEventListener('pointerdown', (e) => { const b = e.target.closest('.produit-carte__media'); if (!b || e.pointerType !== 'mouse' || e.button || mouvementCalme() || b.getAttribute('aria-disabled') === 'true') return; g = { id: b.dataset.id, x: e.clientX, y: e.clientY }; });
    addEventListener('pointermove', (e) => {
      if (!g) return; if (!g.main) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 9) return; const im = $(`.produit-carte[data-id="${g.id}"] .produit-carte__img`); g.l = cadre(im.getBoundingClientRect(), true).l; g.main = faireMain(parId.get(g.id).fruit, g.l); g.main.serrer(true); document.body.classList.add('main-prise'); }
      g.main.m.style.transform = pos(e.clientX, e.clientY, Math.max(-9, Math.min(9, e.movementX))); g.x = e.clientX; g.y = e.clientY;
      grande.hote.classList.toggle('boite--attend', dessus(e));
    });
    const dessus = (e) => { const r = grande.hote.closest('.ma-boite').getBoundingClientRect(); return e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 30 && e.clientY < r.bottom + 20; };
    const lacher = (e) => {
      if (!g) return; const f = g; g = null; if (!f.main) return; document.body.classList.remove('main-prise'); grande.hote.classList.remove('boite--attend'); avale = true; setTimeout(() => { avale = false; }, 0);
      if (e.type === 'pointerup' && dessus(e) && ajouter(f.id, { x: e.clientX, y: e.clientY, l: f.l, main: f.main })) { f.main.m.style.transform = ''; f.main.m.animate([{ transform: pos(e.clientX, e.clientY) }, { transform: pos(e.clientX, e.clientY) }], { duration: 1, fill: 'forwards' }); return; }
      f.main.m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.finally(() => f.main.m.remove());
    };
    addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
    grille.addEventListener('click', (e) => { if (avale) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  const inviter = () => { if (!mouvementCalme()) $$('.produit-carte').filter(visible).slice(0, 6).forEach((c, i) => c.animate([{ transform: 'none' }, { transform: 'translateY(-9px) rotate(-2deg)' }, { transform: 'none' }], { duration: 380, delay: i * 70, easing: 'ease-in-out' })); };

  /* Étape « Mon message » : la dernière boîte se referme, logo posé. */
  function emballer() {
    if (!finale) return; const n = rangees.length; remplir(finale, n ? Math.ceil(n / PAR_BOITE) - 1 : 0, n); finale.couvercle.hidden = true;
    const fermer = () => { finale.couvercle.hidden = false; if (!mouvementCalme()) finale.couvercle.animate([{ transform: 'translateY(-95%) rotate(-10deg) scale(1.14)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.5,0,.6,1)' }); };
    if (mouvementCalme()) fermer(); else setTimeout(fermer, 420);
  }
  clinsDoeil(parId);
  return { maj, poser, emballer, glisser, inviter };
}

/* L’étal vit : de temps en temps une pièce s’entrouvre et montre qu’elle est un dessert. À la souris, celle qu’on survole. */
function clinsDoeil(parId) {
  const ouvrir = (carte, duree) => {
    if (mouvementCalme() || carte.dataset.ouvert !== undefined) return; const im = $('.produit-carte__img', carte), p = parId.get(carte.dataset.id), n = new Image();
    n.src = p.ouvert; carte.dataset.ouvert = '';
    n.decode().then(() => { im.src = p.ouvert; im.animate([{ scale: '1' }, { scale: '1.12 .9' }, { scale: '1' }], { duration: 300, easing: 'ease-out' }); return duree ? pause(duree) : new Promise((r) => carte.addEventListener('pointerleave', r, { once: true })); }).catch(() => {}).then(() => { im.src = p.fruit; delete carte.dataset.ouvert; });
  };
  const cartes = $$('.produit-carte'); let dernier = null;
  setInterval(() => { if (document.hidden || mouvementCalme() || document.querySelector('dialog[open]')) return; const l = cartes.filter((c) => { if (c === dernier || !c.getClientRects().length) return false; const r = c.getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight * .75; }); if (l.length) ouvrir(dernier = l[Math.floor(Math.random() * l.length)], 1500); }, 2600);
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) cartes.forEach((c) => c.addEventListener('pointerenter', () => ouvrir(c)));
}

/* Ouverture de la page : la fraise se fait croquer pendant que l’étal arrive, puis il se garnit (une fois par visite). */
export function ouvrirVitrine() {
  const voile = $('[data-voile]'); if (!voile) return Promise.resolve(); let vue = null; try { vue = sessionStorage.getItem('delices-vitrine'); } catch { /* tant pis */ }
  if (mouvementCalme() || vue || location.hash) { voile.remove(); return Promise.resolve(); }
  try { sessionStorage.setItem('delices-vitrine', 'vue'); } catch { /* rejouée */ }
  voile.dataset.montre = ''; const charge = (src) => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); };
  const imgs = $$('.produit-carte__img').slice(0, 9);
  return croquer($('.croque', voile), [...['store', 'cagette', 'boite', 'main-ouverte', 'main-prend'].map((x) => charge(`${IMG}${x}.webp`)), ...imgs.map((i) => i.decode().catch(() => {}))], { attente: 0, mini: 420, limite: 4000 }).catch(() => {}).then(() => {
    fin(voile.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 420, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' })).then(() => voile.remove());
    $('.store__toile')?.animate([{ transform: 'translateY(-70%)' }, { transform: 'translateY(3%)', offset: .7 }, { transform: 'none' }], { duration: 620, delay: 120, fill: 'backwards', easing: 'ease-out' });
    imgs.forEach((i, k) => i.animate([{ transform: 'translateY(-120%) rotate(-18deg)', opacity: 0 }, { transform: 'translateY(0) scale(1.08,.88)', opacity: 1, offset: .62 }, { transform: 'none' }], { duration: 460, delay: 220 + k * 55, fill: 'backwards', easing: 'ease-out' }));
    return pause(500);
  });
}
