// Arrivée (30/12/2026) : on cueille une fraise, deux mains l’ouvrent, c’est un dessert, la crème coule et découvre la page.
// Une fois par visite, 3,3 s, bouton « Passer ». Jamais jouée si les animations sont coupées. Revoir : index.html?arrivee
// Que des photos (assets/img/arrivee, tools/build_arrivee.py) déplacées par le temps : dessiner(t) ne dépend que de t.
import { croquer } from './chargement.js';
const html = document.documentElement, scene = document.querySelector('.arrivee');
const ranger = () => { delete html.dataset.arrivee; scene.hidden = true; scene.replaceChildren(); };
// Rechargée juste après l’arrivée, Chrome rouvrait la page 1 200 px trop bas : position en haut tant que personne n’a défilé.
history.scrollRestoration = 'manual'; addEventListener('scroll', () => { history.scrollRestoration = 'auto'; }, { once: true, passive: true });
const DUREE = 3300, COUVERT = 2430; // COUVERT : la crème cache tout, la page se prépare dessous
const borne = (x) => Math.max(0, Math.min(1, x)), part = (t, a, b) => borne((t - a) / (b - a));
const sort = (x) => 1 - (1 - x) ** 3, entre = (x) => x ** 2.2, doux = (x) => (x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const rebond = (x) => (x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2);

async function jouer() {
  const $ = (n) => scene.querySelector(`[data-a="${n}"]`), tel = innerWidth < 700;
  const couches = ['fraise', 'main-g', 'main-d', 'tenue', 'fissure', 'ouvert-g', 'ouvert-d', 'fil'], el = {};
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
    const m = sort(part(t, 430, 880)); T(el['main-g'], `translateX(${(1 - m) * -48}%) rotate(${(1 - m) * -10}deg)`); T(el['main-d'], `translateX(${(1 - m) * 48}%) rotate(${(1 - m) * 10}deg)`);
    const tenue = t >= 880, casse = t >= 1360, ouvre = t >= 1500;
    voir(el.fraise, !tenue); voir(el['main-g'], !tenue && t > 430); voir(el['main-d'], !tenue && t > 430);
    voir(el.tenue, tenue && !casse); voir(el.fissure, casse && !ouvre); for (const n of ['ouvert-g', 'ouvert-d', 'fil']) voir(el[n], ouvre);
    // 3. elle craque, les moitiés s’écartent, le coulis s’étire
    const tire = Math.sin(part(t, 880, 1130) * Math.PI) * 5, effort = part(t, 1180, 1360), tremble = effort > 0 && !casse ? Math.sin(t / 9) * .5 * effort : 0;
    const e = sort(part(t, 1500, 2150)), dx = 3.4 - 6.4 * e; // part de la largeur : 0 = la photo telle quelle
    T(el['ouvert-g'], `translateX(${dx}%) rotate(${-2.4 * e + .8}deg)`); T(el['ouvert-d'], `translateX(${-dx}%) rotate(${2.4 * e - .8}deg)`);
    T(el.fil, `scale(${Math.max(.12, 1 - dx / 5.1)}, ${1 + .35 * e})`);
    const pulse = casse ? 1 + .05 * Math.exp(-(t - 1360) / 90) : 1 - .025 * effort, zoom = 1 + entre(part(t, 1800, 2500)) * 1.9;
    T(el.plateau, `translate(-50%, -50%) translate(${tremble}%, ${tire}%) scale(${pulse * zoom})`);
    // les mots, lettre par lettre, puis ils s’écartent
    const part2 = entre(part(t, 1500, 2050));
    lettres.forEach((l, k) => { const p = rebond(part(t, 60 + k * 26, 420 + k * 26)); l.style.transform = `translateY(${(1 - p) * .6 - part2 * 1.7}em) scale(${Math.max(0, p)})`; });
    lettres2.forEach((l, k) => { const p = rebond(part(t, 620 + k * 26, 960 + k * 26)); l.style.transform = `translateY(${(1 - p) * .6 + part2 * 1.9}em) scale(${Math.max(0, p)})`; });
    // 4. la crème descend, ralentit quand elle cache tout, puis quitte l’écran
    const a = part(t, 1750, COUVERT), b = part(t, COUVERT, DUREE), milieu = (V - .72 * H - .12 * H) / 2;
    const y = t < COUVERT ? -H + (milieu + H) * (1 - (1 - a) ** 1.8) : milieu + (V * 1.02 - .08 * H - milieu) * b ** 1.9;
    T(el.creme, `translate(-50%, ${y}px)`); voir(el.creme, t > 1750);
    if (t >= COUVERT) { montrerPage(); el.fond.style.display = 'none'; bouton.hidden = true; }
  };
  scene.dataset.etat = 'joue'; let debut = 0;
  if (html.dataset.arrivee === 'figee') { window.__arrivee = { dessiner, finir }; dessiner(0); return; } // contrôle image par image
  const tic = (n) => { debut ||= n; const t = n - debut; if (t >= DUREE) return finir(); dessiner(t); image = requestAnimationFrame(tic); };
  image = requestAnimationFrame(tic);
}
if (scene) { if (html.dataset.arrivee) jouer().catch((e) => { console.error('Arrivée passée :', e); ranger(); dispatchEvent(new Event('arrivee:page')); [...document.body.children].forEach((x) => { x.inert = false; }); }); else ranger(); }
