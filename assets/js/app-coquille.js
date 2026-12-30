// Délices d’amour — coquille commune des pages de l’application.
// Utilitaires sans dépendance : panier lu et normalisé, annonces, feuilles (dialog natif), mouvement.

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const CLE_PANIER = 'delices_panier_v1';
export const QTE_MAX = 50; // plafond déjà appliqué par le modèle V1 ; à valider par la boutique
export const DM_INSTAGRAM = 'https://ig.me/m/delices.damour.74';
export const euros = c => `${(c / 100).toFixed(2).replace('.', ',')} €`;
export const prixCourt = c => (c % 100 ? euros(c) : `${c / 100} €`); // à l’écran : « 5 € »
export const pieces = n => `${n} pâtisserie${n > 1 ? 's' : ''}`;

/* ---------- Mouvement : choix explicite du visiteur, sinon réglage système ; suivi en direct ---------- */
export const mouvementCalme = () => document.documentElement.dataset.motion === 'calme';

export function suivrePreferenceMouvement() {
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const appliquer = () => {
    let choix = null;
    try { choix = localStorage.getItem('delices-animations'); } catch { /* stockage refusé */ }
    const d = document.documentElement;
    d.dataset.reduit = mq.matches ? 'oui' : 'non';
    d.dataset.motion = choix === 'on' ? 'on' : choix === 'calme' ? 'calme' : (mq.matches ? 'calme' : 'on');
    if (d.dataset.motion === 'calme' && document.getAnimations) {
      for (const a of document.getAnimations()) { try { a.finish(); } catch { a.cancel(); } }
    }
  };
  mq.addEventListener?.('change', appliquer);
  appliquer();
}

/* ---------- Panier : seuls les identifiants connus et des quantités entières bornées sont acceptés.
   Un prix éventuellement stocké est ignoré : le prix vient toujours du catalogue. ---------- */
/* lots : Map id → nombre vendu d’un coup (les barres : 6). Une quantité hors lot est arrondie au lot du dessus. */
export const maxDe = (lot = 1) => Math.floor(QTE_MAX / lot) * lot;
export function normaliserPanier(brut, idsConnus, lots) {
  const rapport = { ignores: 0, bornes: 0 };
  if (!Array.isArray(brut)) return { lignes: [], rapport: { ...rapport, ignores: brut == null ? 0 : 1 } };
  const vus = new Map();
  for (const it of brut) {
    const id = it && typeof it === 'object' && typeof it.id === 'string' ? it.id : null;
    const q = it ? it.qty : undefined;
    if (!id || !idsConnus.has(id) || !Number.isInteger(q) || q < 1) { rapport.ignores++; continue; }
    const total = (vus.get(id) || 0) + q;
    if (total > QTE_MAX) rapport.bornes++;
    vus.set(id, Math.min(QTE_MAX, total));
  }
  return { lignes: [...vus].map(([id, qty]) => { const lot = lots?.get(id) || 1; return { id, qty: Math.min(maxDe(lot), Math.ceil(qty / lot) * lot) }; }), rapport };
}

export function lirePanierStocke() {
  try {
    const brut = localStorage.getItem(CLE_PANIER);
    return { ok: true, valeur: brut ? JSON.parse(brut) : [] };
  } catch {
    return { ok: false, valeur: [] };
  }
}

/* ---------- Annonces : une seule zone polie, plus un toast visible quand utile ---------- */
export function annoncer(texte) {
  const z = $('#annonces-sr');
  if (!z) return;
  z.textContent = '';
  setTimeout(() => { z.textContent = texte; }, 30);
}
let minuterieToast;
export function toast(texte, duree = 5000) {
  const t = $('#annonce');
  if (!t) return;
  t.textContent = texte;
  clearTimeout(minuterieToast);
  minuterieToast = setTimeout(() => { t.textContent = ''; }, duree);
}

/* ---------- Feuilles (dialog natif) : fond inerte, Échap, retour du focus fiable ---------- */
export function ouvrirFeuille(dialog, { declencheur = document.activeElement, focus } = {}) {
  dialog._declencheur = declencheur;
  if (!dialog.open) dialog.showModal();
  dialog.classList.add('is-open');
  const cible = typeof focus === 'function' ? focus() : focus;
  if (cible) cible.focus({ preventScroll: false });
}

export function fermerFeuille(dialog, { retour } = {}) {
  if (!dialog.open) return;
  dialog.classList.remove('is-open');
  dialog.close();
  let cible = typeof retour === 'function' ? retour() : retour;
  if (!cible || !cible.isConnected) cible = dialog._declencheur;
  if (cible && cible.isConnected && typeof cible.focus === 'function') cible.focus();
}

/* Échap et clic sur le fond (hors de la boîte, coordonnées vérifiées) ferment la feuille. */
export function brancherFeuille(dialog, fermer) {
  dialog.addEventListener('cancel', e => { e.preventDefault(); fermer(); });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const boite = dialog.firstElementChild?.getBoundingClientRect();
    if (!boite) return;
    const dehors = e.clientX < boite.left || e.clientX > boite.right || e.clientY < boite.top || e.clientY > boite.bottom;
    if (dehors) fermer();
  });
}

/* ---------- FLIP ciblé : seulement translate/opacity, annulable, rien en mode calme ---------- */
export function flip(elements, appliquer, { duree = 240, seuil = 640 } = {}) {
  if (mouvementCalme()) { appliquer(); return; }
  const avant = new Map();
  for (const el of elements) {
    if (el.getClientRects().length) avant.set(el, el.getBoundingClientRect());
    for (const a of el.getAnimations()) a.cancel();
  }
  appliquer();
  for (const el of elements) {
    if (!el.getClientRects().length) continue;
    const a = avant.get(el);
    const b = el.getBoundingClientRect();
    if (!a) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); continue; }
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (!dx && !dy) continue;
    if (Math.hypot(dx, dy) > seuil) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); continue; }
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: duree, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
}

/* ---------- Barre panier sur les pages sans catalogue complet (récompenses, compte) ---------- */
export function afficherBarrePanierExterne(prixParId) {
  const { valeur } = lirePanierStocke();
  const { lignes } = normaliserPanier(valeur, new Set(prixParId.keys()));
  const nb = lignes.reduce((t, l) => t + l.qty, 0);
  const total = lignes.reduce((t, l) => t + l.qty * prixParId.get(l.id), 0);
  for (const c of $$('[data-cart-count]')) { c.textContent = nb; c.dataset.vide = nb ? 'non' : 'oui'; }
  const lien = $('[data-lien-panier]');
  if (lien) lien.setAttribute('aria-label', nb ? `Voir mon panier (${pieces(nb)}, ${prixCourt(total)})` : 'Voir mon panier (vide)');
  const barre = $('#barre-panier');
  if (!barre) return;
  barre.hidden = nb === 0;
  document.body.classList.toggle('a-panier', nb > 0);
  if (!nb) return;
  $('[data-cart-count-barre]', barre).textContent = nb;
  $('[data-cart-subtitle]', barre).textContent = pieces(nb);
  $('[data-cart-total]', barre).textContent = prixCourt(total);
}

/* Clavier virtuel ouvert (visualViewport réduit) : on retire les barres fixes du bas. */
export function surveillerClavier() {
  const vv = window.visualViewport;
  if (!vv) return;
  // Ignorer le zoom au pincement (scale > 1) : seul un viewport rétréci à l’échelle 1 signale le clavier.
  const maj = () => document.documentElement.classList.toggle('clavier-ouvert', vv.scale < 1.05 && vv.height < window.innerHeight * 0.72);
  vv.addEventListener('resize', maj);
}

export const nouvelleCle = prefixe => `${prefixe}-${(crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`)}`;
