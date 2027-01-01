// Arrivée (01/01/2027) : deux mains cueillent une fraise, deux crocs, c’est un dessert, la crème coule et découvre la page.
// Une fois par visite, 3,5 s, bouton « Passer ». Jamais jouée si les animations sont coupées. Revoir : index.html?arrivee
// Que des photos (assets/img/arrivee, tools/build_arrivee.py et build_arrivee_croc.py) déplacées par le temps : dessiner(t) ne dépend que de t.
import { croquer } from './chargement.js';
const html = document.documentElement, scene = document.querySelector('.arrivee');
const ranger = () => { delete html.dataset.arrivee; scene.hidden = true; scene.replaceChildren(); };
// Rechargée juste après l’arrivée, Chrome rouvrait la page 1 200 px trop bas : position en haut tant que personne n’a défilé.
history.scrollRestoration = 'manual'; addEventListener('scroll', () => { history.scrollRestoration = 'auto'; }, { once: true, passive: true });
const CROC1 = 1200, CROC2 = 1560, DUREE = 3500, COUVERT = 2630; // COUVERT : la crème cache tout, la page se prépare dessous
const borne = (x) => Math.max(0, Math.min(1, x)), part = (t, a, b) => borne((t - a) / (b - a));
const sort = (x) => 1 - (1 - x) ** 3, entre = (x) => x ** 2.2, doux = (x) => (x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const rebond = (x) => (x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2);

async function jouer() {
  const $ = (n) => scene.querySelector(`[data-a="${n}"]`), tel = innerWidth < 700;
  const couches = ['main-g', 'main-d', 'fraise', 'mordue1', 'mordue2', 'pouce-g', 'pouce-d'], el = {};
  for (const n of [...couches, 'plateau', 'branche', 'creme', 'l1', 'l2', 'fond']) el[n] = $(n);
  const dehors = [...document.body.children].filter((x) => x !== scene && x.tagName !== 'SCRIPT'); dehors.forEach((x) => { x.inert = true; });
  let fini = false, montree = false, image = 0;
  const montrerPage = () => { if (montree) return; montree = true; scene.dataset.etat = 'crème'; dispatchEvent(new Event('arrivee:page')); };
  const finir = () => {
    if (fini) return; fini = true; cancelAnimationFrame(image); montrerPage(); dehors.forEach((x) => { x.inert = false; });
    ranger(); removeEventListener('keydown', touche); removeEventListener('wheel', passer);
  };
  const passer = () => { if (fini) return; montrerPage(); scene.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished.then(finir, finir); };
  const touche = (e) => { if (['Escape', 'Enter', ' ', 'ArrowDown'].includes(e.key)) { e.preventDefault(); passer(); } };
  addEventListener('keydown', touche); addEventListener('wheel', passer, { passive: true }); scene.addEventListener('click', passer);
  try { sessionStorage.setItem('delices-arrivee', 'vue'); } catch { /* rejouée à la prochaine page */ }

  for (const n of couches) el[n].src = `assets/img/arrivee/${n}${tel ? '-m' : ''}.webp`;
  el.branche.src = 'assets/img/arrivee/branche.webp'; el.creme.src = 'assets/img/arrivee/creme.webp';
  await croquer($('chargement'), [...couches, 'branche', 'creme'].map((n) => el[n].decode()), { attente: 350, limite: 6000 }).catch(passer);
  if (fini) return;

  const T = (e, v) => { e.style.transform = v; }, voir = (e, o) => { e.style.visibility = o ? 'visible' : 'hidden'; };
  const lettres = [...scene.querySelectorAll('[data-a="l1"] .l')], lettres2 = [...scene.querySelectorAll('[data-a="l2"] .l')];
  const bouton = scene.querySelector('button'), H = el.creme.offsetHeight, V = innerHeight;
  const dessiner = (t) => {
    // 1. la fraise pend à sa branche, elle balance
    const tombe = rebond(part(t, 0, 560)), pris = part(t, 640, 880), balance = Math.sin(t / 150) * 5 * (1 - part(t, 0, 900));
    const chute = (1 - tombe) * -110, centre = 13 * (1 - sort(pris));
    T(el.fraise, `translate(${centre}%, ${chute}%) rotate(${(26 + balance) * (1 - sort(pris))}deg)`);
    const lache = part(t, 900, 1300);
    T(el.branche, `translate(${17.5}%, ${chute - entre(lache) * 95}%) rotate(${balance * .5 - Math.sin(lache * 9) * 9 * (1 - lache)}deg)`); voir(el.branche, lache < 1);
    // 2. deux mains la prennent et la tirent
    const m = sort(part(t, 430, 880)), ecart = 3 + (1 - m) * 48; // les pouces passent devant la fraise, les doigts derrière
    for (const n of ['main-g', 'pouce-g']) { T(el[n], `translateX(${-ecart}%) rotate(${(1 - m) * -10}deg)`); voir(el[n], t > 430); }
    for (const n of ['main-d', 'pouce-d']) { T(el[n], `translateX(${ecart}%) rotate(${(1 - m) * 10}deg)`); voir(el[n], t > 430); }
    voir(el.fraise, t < CROC1); voir(el.mordue1, t >= CROC1 && t < CROC2); voir(el.mordue2, t >= CROC2);
    // 3. deux crocs : elle s’approche de la bouche, on mord, elle repart en vibrant un peu
    const tire = Math.sin(part(t, 880, 1130) * Math.PI) * 5;
    const croc = (c, f) => (t < c ? f * entre(part(t, c - 150, c)) : f * Math.exp(-(t - c) / 85) * Math.cos((t - c) / 38));
    const mord = croc(CROC1, .09) + croc(CROC2, .13), zoom = 1 + entre(part(t, 2000, 2700)) * 1.9;
    T(el.plateau, `translate(-50%, -50%) translateY(${tire + mord * 14}%) rotate(${mord * -14}deg) scale(${(1 + mord) * zoom})`);
    // les mots, lettre par lettre, puis ils s’écartent
    const part2 = entre(part(t, 1800, 2300));
    lettres.forEach((l, k) => { const p = rebond(part(t, 60 + k * 26, 420 + k * 26)); l.style.transform = `translateY(${(1 - p) * .6 - part2 * 1.7}em) scale(${Math.max(0, p)})`; });
    lettres2.forEach((l, k) => { const p = rebond(part(t, 620 + k * 26, 960 + k * 26)); l.style.transform = `translateY(${(1 - p) * .6 + part2 * 1.9}em) scale(${Math.max(0, p)})`; });
    // 4. la crème descend, ralentit quand elle cache tout, puis quitte l’écran
    const a = part(t, 1950, COUVERT), b = part(t, COUVERT, DUREE), milieu = (V - .72 * H - .12 * H) / 2;
    const y = t < COUVERT ? -H + (milieu + H) * (1 - (1 - a) ** 1.8) : milieu + (V * 1.02 - .08 * H - milieu) * b ** 1.9;
    T(el.creme, `translate(-50%, ${y}px)`); voir(el.creme, t > 1950);
    if (t >= COUVERT) { montrerPage(); el.fond.style.display = 'none'; bouton.hidden = true; }
  };
  scene.dataset.etat = 'joue'; let debut = 0;
  if (html.dataset.arrivee === 'figee') { window.__arrivee = { dessiner, finir }; dessiner(0); return; } // contrôle image par image
  const tic = (n) => { debut ||= n; const t = n - debut; if (t >= DUREE) return finir(); dessiner(t); image = requestAnimationFrame(tic); };
  image = requestAnimationFrame(tic);
}
if (scene) { if (html.dataset.arrivee) jouer().catch((e) => { console.error('Arrivée passée :', e); ranger(); dispatchEvent(new Event('arrivee:page')); [...document.body.children].forEach((x) => { x.inert = false; }); }); else ranger(); }
