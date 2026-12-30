/**
 * Délices d’amour — Commander (V2).
 * Commande invitée : panier → « Mon message » → copier → Instagram → coller/envoyer → confirmation humaine.
 * Aucun envoi automatique, aucune API Meta, aucun point pour une copie ou un clic, panier jamais vidé à la sortie.
 * Rendu par clés : les lignes et cartes existantes sont mises à jour sur place (le focus ne se perd pas).
 */
import {
  $, $$, CLE_PANIER, QTE_MAX, DM_INSTAGRAM, euros, prixCourt, pieces, suivrePreferenceMouvement, mouvementCalme, maxDe,
  normaliserPanier, lirePanierStocke, annoncer, ouvrirFeuille, fermerFeuille, brancherFeuille, flip, surveillerClavier,
} from './app-coquille.js';
import { ico } from './icones.js';
import { creerBoites, ouvrirVitrine } from './vitrine-commande.js';

suivrePreferenceMouvement();
let ouverture = Promise.resolve();
try { ouverture = ouvrirVitrine(); } catch (e) { console.error('Ouverture de la vitrine passée :', e); document.querySelector('[data-voile]')?.remove(); }
surveillerClavier();

function chargerCatalogue() {
  const el = document.getElementById('boutique-data');
  if (!el) throw new Error('données du catalogue absentes');
  const liste = JSON.parse(el.textContent);
  if (!Array.isArray(liste) || liste.length < 12) throw new Error('catalogue incomplet');
  for (const p of liste) {
    if (!p || typeof p.id !== 'string' || typeof p.nom !== 'string' || !(p.prixCentimes === null || (Number.isInteger(p.prixCentimes) && p.prixCentimes > 0))) {
      throw new Error('catalogue invalide');
    }
  }
  return liste;
}

function signalerCatalogueIndisponible(err) {
  const panneau = $('#erreur-boutique');
  if (panneau) panneau.hidden = false;
  for (const b of $$('[data-action="ajouter"], #header-cart-btn')) b.setAttribute('aria-disabled', 'true');
  $('#btn-reessayer-boutique')?.addEventListener('click', () => location.reload());
  console.warn(`Panier indisponible : ${err.message}`);
}

let catalogue = null;
try { catalogue = chargerCatalogue(); } catch (err) { signalerCatalogueIndisponible(err); }
if (catalogue) demarrer(catalogue);

function demarrer(catalogue) {
  const parId = new Map(catalogue.map(p => [p.id, p]));
  const ids = new Set(parId.keys());
  const lots = new Map(catalogue.map(p => [p.id, p.lot || 1])); // les barres se prennent par 6
  const lotDe = id => lots.get(id) || 1;
  const plafond = id => maxDe(lotDe(id));
  const drawer = $('#drawer-panier');
  const fiche = $('#modal-fiche');
  const boiteBtn = $('#btn-ma-boite');
  const enteteBtn = $('#header-cart-btn');
  const liste = $('#panier-lignes-liste');
  const zone = $('#recap-message-texte');
  const etatEnvoiZone = $('#etat-envoi');
  const lignesDom = new Map();
  let boites = null; // décor : une panne ici ne touche pas au panier
  try { boites = creerBoites(parId); } catch (e) { console.error('Boîte non affichée :', e); }
  let neuves = [];

  /* ---------- État du panier (identifiants + quantités seulement) ---------- */
  const lu = lirePanierStocke();
  let stockageOk = lu.ok;
  const { lignes, rapport } = normaliserPanier(lu.valeur, ids, lots);
  let panier = lignes;
  if (rapport.ignores || rapport.bornes) {
    const note = $('#note-import');
    note.textContent = rapport.ignores
      ? 'Une partie de la commande enregistrée était illisible : elle a été retirée. Vérifiez vos pâtisseries.'
      : `Quantité ramenée à ${QTE_MAX} par parfum (maximum) : précisez davantage dans votre message.`;
    note.hidden = false;
  }

  const qte = id => panier.find(i => i.id === id)?.qty || 0;
  const totaux = () => panier.reduce((t, i) => {
    t.pieces += i.qty;
    const c = parId.get(i.id).prixCentimes;
    if (c === null) t.aConfirmer += i.qty; else t.centimes += i.qty * c;
    return t;
  }, { pieces: 0, centimes: 0, aConfirmer: 0 });
  /* Les nouveautés n’ont pas encore de prix : on le dit, on ne l’invente pas. */
  const totalTexte = ({ centimes, aConfirmer }) => (!aConfirmer ? prixCourt(centimes) : centimes ? `${prixCourt(centimes)} + prix en message` : 'prix en message');
  const prixDe = p => (p.prixCentimes === null ? 'prix en message' : prixCourt(p.prixCentimes));

  function sauvegarder() {
    let ok = true;
    try { localStorage.setItem(CLE_PANIER, JSON.stringify(panier.map(({ id, qty }) => ({ id, qty })))); } catch { ok = false; }
    if (ok !== stockageOk) {
      stockageOk = ok;
      if (!ok) annoncer('Votre commande ne pourra pas être mémorisée sur cet appareil.');
    }
    $('#note-stockage').hidden = stockageOk;
  }

  /* ---------- Rendu ---------- */
  function rafraichir(anime = false) {
    const t = totaux(), { pieces: n, centimes } = t, total = totalTexte(t);
    for (const c of $$('[data-cart-count]')) { c.textContent = n; c.dataset.vide = n ? 'non' : 'oui'; }
    if (enteteBtn.getAttribute('aria-disabled') !== 'true') {
      enteteBtn.setAttribute('aria-label', n ? `Ouvrir ma commande (${pieces(n)}, ${total})` : 'Ouvrir ma commande (vide)');
    }
    compter($('[data-boite-total]'), centimes, t.aConfirmer);
    boiteBtn.setAttribute('aria-disabled', n ? 'false' : 'true');
    $('[data-boite-pieces]').hidden = !n; $('[data-boite-pieces]').textContent = n;
    boiteBtn.setAttribute('aria-label', n ? `Commander ma boîte : ${pieces(n)}, ${total}` : 'Commander (votre boîte est vide)');
    $('#note-prix').hidden = !t.aConfirmer;
    neuves = boites?.maj(panier, anime) || [];

    for (const p of catalogue) {
      const q = qte(p.id);
      const badge = document.querySelector(`[data-qty-badge="${p.id}"]`);
      if (badge) { badge.hidden = q === 0; badge.textContent = q; }
      const btn = document.querySelector(`.produit-carte__media[data-id="${p.id}"]`);
      if (btn) {
        btn.setAttribute('aria-label', `Mettre ${lotDe(p.id) > 1 ? `${lotDe(p.id)} ` : ''}${p.nom} dans ma boîte, ${prixDe(p)}${q ? ` (déjà ${q})` : ''}`);
        btn.setAttribute('aria-disabled', q >= plafond(p.id) ? 'true' : 'false');
      }
    }

    $('[data-cart-count-label]').textContent = `(${n})`;
    $('#panier-vide').hidden = n > 0;
    $('#panier-plein').hidden = n === 0;
    $('#pied-panier').hidden = n === 0;
    $('#panier-total-pieces').textContent = n;
    $('#panier-total-euros').textContent = total;
    majLignes();
    if (drawer.dataset.etape === 'message') {
      if (n === 0) afficherEtape('panier');
      else { genererMessage(); majResume(); }
    }
    sauvegarder();
  }

  /* Le total monte ou descend euro par euro, comme une caisse. */
  function compter(el, centimes, aConfirmer) {
    const ecrire = c => { el.textContent = aConfirmer ? (c ? `${prixCourt(c)} +` : 'message') : prixCourt(c); }; // « + » : une nouveauté sans prix est dans la boîte
    const de = Number(el.dataset.centimes || 0); el.dataset.centimes = centimes; clearInterval(el._compte);
    if (mouvementCalme() || de === centimes) { ecrire(centimes); return; }
    let k = 0; const pas = 8; el._compte = setInterval(() => { k++; ecrire(k >= pas ? centimes : Math.round((de + (centimes - de) * k / pas) / 100) * 100); if (k >= pas) clearInterval(el._compte); }, 45);
  }

  function creerLigne(p) {
    const li = document.createElement('li');
    li.className = 'panier-ligne';
    li.dataset.id = p.id;
    li.innerHTML = `
      <img class="panier-ligne__img" src="${p.fruit}" alt="" width="64" height="64" decoding="async">
      <div class="panier-ligne__infos"><h3 class="panier-ligne__nom">${p.nom}</h3><span class="panier-ligne__prix-unit nombre">${lotDe(p.id) > 1 ? `Par ${lotDe(p.id)}${p.prixCentimes === null ? '' : ' · '}` : ''}${p.prixCentimes === null ? (lotDe(p.id) > 1 ? '' : 'Nouveauté') : `${prixCourt(p.prixCentimes)} la pièce`}</span></div>
      <span class="panier-ligne__total nombre"></span>
      <div class="panier-ligne__actions">
        <div class="stepper stepper--compact" role="group" aria-label="Quantité : ${p.nom}">
          <button type="button" class="stepper__btn" data-action="panier-minus" data-id="${p.id}">${ico('moins', 20)}</button>
          <span class="stepper__valeur nombre"></span>
          <button type="button" class="stepper__btn" data-action="panier-plus" data-id="${p.id}" aria-label="${p.nom} : ${lotDe(p.id) > 1 ? `${lotDe(p.id)} de plus` : 'une pièce de plus'}">${ico('plus', 20)}</button>
        </div>
        <button type="button" class="panier-ligne__supprimer" data-action="panier-suppr" data-id="${p.id}" aria-label="Retirer ${p.nom}">${ico('poubelle', 20)}</button>
      </div>`;
    return li;
  }

  function majLignes() {
    const presents = new Set(panier.map(i => i.id));
    for (const [id, li] of lignesDom) if (!presents.has(id)) { li.remove(); lignesDom.delete(id); }
    let curseur = liste.firstElementChild;
    for (const item of panier) {
      const p = parId.get(item.id);
      let li = lignesDom.get(item.id);
      if (!li) {
        li = creerLigne(p);
        lignesDom.set(item.id, li);
        if (drawer.open && !mouvementCalme()) li.classList.add('est-nouvelle');
      }
      if (li === curseur) curseur = curseur.nextElementSibling;
      else liste.insertBefore(li, curseur);
      li.querySelector('.stepper__valeur').textContent = item.qty;
      li.querySelector('.panier-ligne__total').textContent = p.prixCentimes === null ? 'prix en message' : prixCourt(item.qty * p.prixCentimes);
      li.querySelector('[data-action="panier-minus"]').setAttribute('aria-label', item.qty <= lotDe(p.id) ? `${p.nom} : retirer` : `${p.nom} : ${lotDe(p.id) > 1 ? `${lotDe(p.id)} de moins` : 'une pièce de moins'}`);
      li.querySelector('[data-action="panier-plus"]').setAttribute('aria-disabled', item.qty >= plafond(p.id) ? 'true' : 'false');
    }
  }

  /* ---------- Actions panier ---------- */
  function ajouter(id, n, depuis) {
    const p = parId.get(id);
    if (!p) return false;
    const avant = qte(id), max = plafond(id);
    if (avant >= max) {
      annoncer(`${max} pièces au maximum par parfum par commande : précisez davantage dans votre message.`);
      return false;
    }
    const apres = Math.min(max, avant + n * lotDe(id)); // n = nombre de gestes : un geste sur les barres en pose 6
    const item = panier.find(i => i.id === id);
    if (item) item.qty = apres; else panier.push({ id, qty: apres });
    rafraichir(true);
    boites?.poser(id, neuves, depuis);
    annoncer(`${p.nom} : ${apres} dans votre commande. Total ${totalTexte(totaux())}.`);
    return true;
  }

  function changerQte(id, delta) {
    const item = panier.find(i => i.id === id);
    if (!item) return;
    delta *= lotDe(id);
    if (item.qty + delta < 1) { retirer(id, 'panier-minus'); return; }
    item.qty = Math.min(plafond(id), item.qty + delta);
    rafraichir();
    annoncer(`${parId.get(id).nom} : ${item.qty}. Total ${totalTexte(totaux())}.`);
  }

  let dernierRetrait = null;
  function retirer(id, action) {
    const idx = panier.findIndex(i => i.id === id);
    if (idx < 0) return;
    const avaitFocus = lignesDom.get(id)?.contains(document.activeElement);
    const [item] = panier.splice(idx, 1);
    dernierRetrait = { item: { ...item }, idx };
    const voisin = panier[idx] || panier[idx - 1];
    rafraichir();
    const p = parId.get(id);
    $('#annulation-texte').textContent = `Retiré : ${p.nom} (${item.qty}).`;
    $('#annulation-retrait').hidden = false;
    if (avaitFocus) {
      const cible = voisin ? lignesDom.get(voisin.id)?.querySelector(`[data-action="${action}"]`) : $('#btn-annuler-retrait');
      cible?.focus();
    }
    annoncer(`Retiré : ${p.nom}. ${panier.length ? `Total ${totalTexte(totaux())}.` : 'La boîte est vide.'} Vous pouvez annuler.`);
  }

  $('#btn-annuler-retrait').addEventListener('click', () => {
    if (!dernierRetrait) return;
    const { item, idx } = dernierRetrait;
    dernierRetrait = null;
    const existant = panier.find(i => i.id === item.id);
    if (existant) existant.qty = Math.min(plafond(item.id), existant.qty + item.qty);
    else panier.splice(Math.min(idx, panier.length), 0, item);
    $('#annulation-retrait').hidden = true;
    rafraichir();
    lignesDom.get(item.id)?.querySelector('[data-action="panier-minus"]')?.focus();
    annoncer(`${parId.get(item.id).nom} remis dans la boîte.`);
  });

  liste.addEventListener('click', e => {
    const b = e.target.closest('button[data-action]');
    if (!b) return;
    if (b.getAttribute('aria-disabled') === 'true') {
      annoncer(`${QTE_MAX} pièces au maximum par parfum par commande.`);
      return;
    }
    const { action, id } = b.dataset;
    if (action === 'panier-plus') changerQte(id, 1);
    else if (action === 'panier-minus') changerQte(id, -1);
    else if (action === 'panier-suppr') retirer(id, 'panier-suppr');
  });

  /* ---------- Catalogue : ajout, fiche, filtres ---------- */
  $('#catalogue-grille').addEventListener('click', e => {
    const ajout = e.target.closest('[data-action="ajouter"]');
    if (ajout) {
      if (ajout.getAttribute('aria-disabled') === 'true') { annoncer(`${QTE_MAX} pièces au maximum par parfum par commande.`); return; }
      ajouter(ajout.dataset.id, 1);
      return;
    }
    const detail = e.target.closest('[data-action="detail"]');
    if (detail) ouvrirFiche(detail.dataset.id, detail);
  });

  const filtres = $$('.filtre');
  for (const f of filtres) {
    const n = catalogue.filter(p => f.dataset.filter === 'all' || p.categorie === f.dataset.filter).length;
    f.querySelector('.filtre__nb').textContent = n;
    f.addEventListener('click', () => {
      if (f.getAttribute('aria-pressed') === 'true') return;
      const choix = f.dataset.filter;
      const cartes = $$('.produit-carte');
      flip(cartes, () => {
        for (const c of cartes) c.classList.toggle('is-hidden', !(choix === 'all' || c.dataset.categorie === choix));
        for (const x of filtres) x.setAttribute('aria-pressed', x === f ? 'true' : 'false');
      });
      annoncer(`${f.firstChild.textContent.trim()} : ${n} pâtisseries affichées.`);
    });
  }

  let ficheParfum = null;
  let ficheQte = 1;
  function majFiche() {
    const lot = lotDe(ficheParfum.id);
    $('#modal-qty-val').textContent = ficheQte * lot;
    $('#modal-total-btn').textContent = ficheParfum.prixCentimes === null ? 'prix en message' : prixCourt(ficheQte * lot * ficheParfum.prixCentimes);
    $('#modal-qty-minus').setAttribute('aria-disabled', ficheQte <= 1 ? 'true' : 'false');
    $('#modal-qty-plus').setAttribute('aria-disabled', (ficheQte + 1) * lotDe(ficheParfum.id) > plafond(ficheParfum.id) - qte(ficheParfum.id) ? 'true' : 'false');
  }
  function ouvrirFiche(id, declencheur) {
    const p = parId.get(id);
    if (!p) return;
    ficheParfum = p;
    ficheQte = 1;
    $('#modal-titre').textContent = p.nom;
    $('#modal-prix').textContent = prixDe(p);
    $('#modal-desc').textContent = p.composition;
    const img = $('#modal-img');
    img.src = p.photoGrand;
    img.alt = p.photoAlt;
    fiche.dataset.detoure = p.detoure ? 'oui' : 'non'; fiche.style.setProperty('--fond', p.couleur);
    $('#modal-cat').textContent = `${p.etiquette || (p.categorie === 'fruite' ? 'Fruité' : 'Gourmand')}${lotDe(id) > 1 ? ` · vendues par ${lotDe(id)}` : ''}`;
    $('#modal-noix').hidden = !p.noix;
    majFiche();
    ouvrirFeuille(fiche, { declencheur, focus: $('#modal-fiche-fermer') });
    $('.produit-modal__defile', fiche).scrollTop = 0;
  }
  const fermerFiche = () => fermerFeuille(fiche);
  brancherFeuille(fiche, fermerFiche);
  $('#modal-fiche-fermer').addEventListener('click', fermerFiche);
  $('#modal-qty-minus').addEventListener('click', () => {
    if (ficheQte <= 1) return;
    ficheQte--;
    majFiche();
    annoncer(`Quantité : ${ficheQte * lotDe(ficheParfum.id)}`);
  });
  $('#modal-qty-plus').addEventListener('click', () => {
    if ((ficheQte + 1) * lotDe(ficheParfum.id) > plafond(ficheParfum.id) - qte(ficheParfum.id)) { annoncer(`${QTE_MAX} pièces au maximum par parfum par commande.`); return; }
    ficheQte++;
    majFiche();
    annoncer(`Quantité : ${ficheQte * lotDe(ficheParfum.id)}`);
  });
  $('#modal-ajouter-btn').addEventListener('click', () => {
    if (!ficheParfum) return;
    const id = ficheParfum.id;
    fermerFiche();
    ajouter(id, ficheQte);
  });

  /* ---------- Feuille panier : deux étapes ---------- */
  const visible = el => el && el.isConnected && el.getClientRects().length > 0;
  function ouvrirPanier(declencheur) {
    afficherEtape('panier', { focus: false });
    ouvrirFeuille(drawer, { declencheur, focus: $('#panier-titre') });
    boiteBtn.setAttribute('aria-expanded', 'true');
  }
  function fermerPanier() {
    fermerFeuille(drawer, { retour: () => (visible(drawer._declencheur) ? drawer._declencheur : enteteBtn) });
    boiteBtn.setAttribute('aria-expanded', 'false');
    $('#annulation-retrait').hidden = true;
    dernierRetrait = null;
  }
  brancherFeuille(drawer, fermerPanier);
  enteteBtn.addEventListener('click', () => { if (enteteBtn.getAttribute('aria-disabled') !== 'true') ouvrirPanier(enteteBtn); });
  boiteBtn.addEventListener('click', () => { if (panier.length) ouvrirPanier(boiteBtn); else { annoncer('Votre boîte est vide : touchez d’abord un trompe-l’œil.'); boites?.inviter(); } });
  $('#drawer-fermer-btn').addEventListener('click', fermerPanier);
  $('[data-fermer-panier]').addEventListener('click', fermerPanier);
  $('#panier-vide-cta').addEventListener('click', fermerPanier);

  function majResume() {
    const t = totaux();
    $('#message-resume').textContent = `${pieces(t.pieces)} · ${totalTexte(t)} · espèces au retrait`;
  }
  function afficherEtape(nom, { focus = true } = {}) {
    drawer.dataset.etape = nom;
    $('#etape-panier').hidden = nom !== 'panier';
    $('#etape-message').hidden = nom !== 'message';
    if (nom === 'message') { genererMessage(); majResume(); boites?.emballer(); }
    if (focus) (nom === 'message' ? $('#message-titre') : $('#panier-titre')).focus();
  }
  $('#btn-preparer-message').addEventListener('click', () => { if (panier.length) afficherEtape('message'); });
  $('#btn-retour-panier').addEventListener('click', () => afficherEtape('panier'));

  /* ---------- Message (format inchangé depuis la V1) ---------- */
  const champs = ['#client-nom', '#client-creneau', '#client-remarque'].map(s => $(s));
  function genererMessage() {
    const { pieces: n, centimes, aConfirmer } = totaux();
    if (!n) { zone.value = ''; return; }
    const lignesTexte = panier.map(i => {
      const p = parId.get(i.id);
      if (p.prixCentimes === null) return `• ${i.qty}× ${p.nom}${lotDe(p.id) > 1 ? `, par ${lotDe(p.id)}` : ''} (prix à me confirmer)`;
      return `• ${i.qty}× ${p.nom} (${p.prix} €) = ${((i.qty * p.prixCentimes) / 100).toFixed(2).replace('.', ',')} €`;
    }).join('\n');
    const [nom, creneau, remarque] = champs.map(c => c.value.trim());
    let details = '';
    if (nom) details += `\nPrénom / Pseudo : ${nom}`;
    if (creneau) details += `\nCréneau souhaité : ${creneau}`;
    if (remarque) details += `\nRemarque : ${remarque}`;
    zone.value = [
      'Bonjour Délices d’amour ! 👋',
      'Je souhaite commander pour un retrait à Cluses / Marnaz :',
      '',
      lignesTexte,
      '--------------------------',
      aConfirmer ? `Total hors nouveautés : ${euros(centimes)} (${n} pièce${n > 1 ? 's' : ''} en tout)` : `Total : ${euros(centimes)} (${n} pièce${n > 1 ? 's' : ''})`,
      details,
      '',
      'Règlement en espèces au retrait sur place.',
      'Pouvez-vous me confirmer la disponibilité et le créneau ?',
      'Merci beaucoup !',
    ].filter(l => l !== '').join('\n');
  }
  for (const c of champs) {
    c.addEventListener('input', () => {
      genererMessage();
      if (['instagram-ouvert', 'fenetre-bloquee', 'copie-seule', 'retour'].includes(etatEnvoiZone.dataset.etat)) etatEnvoi('modifie');
    });
  }

  /* ---------- Copie : succès réel seulement ; sinon texte sélectionné et lien manuel ---------- */
  function selectionnerMessage() {
    $('#details-message').open = true;
    zone.focus({ preventScroll: true });
    zone.select();
    zone.setSelectionRange(0, zone.value.length);
    zone.scrollIntoView({ block: 'nearest' });
  }
  async function copierTexte() {
    const texte = zone.value;
    if (!texte) return false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try { await navigator.clipboard.writeText(texte); return true; } catch { /* refus : repli par sélection */ }
    }
    selectionnerMessage();
    try { return document.execCommand('copy') === true; } catch { return false; }
  }

  const lienIg = libelle => `<a class="btn btn--secondaire btn--sm" href="${DM_INSTAGRAM}" target="_blank" rel="noopener" data-lien-manuel>${ico('insta', 18)}<span>${libelle}</span></a>`;
  const MODELES = {
    'copie-impossible': () => `<div class="etat etat--erreur">${ico('alerte')}<div><strong>La copie automatique n’a pas fonctionné.</strong> Le message est sélectionné plus haut : copiez-le (appui long, puis Copier), ouvrez Instagram et collez-le.<div class="etat__actions">${lienIg('Ouvrir Instagram')}</div></div></div>`,
    'fenetre-bloquee': () => `<div class="etat etat--info">${ico('check')}<div><strong>Message copié.</strong> Instagram ne s’est pas ouvert tout seul : touchez « Ouvrir Instagram », puis collez le message.<div class="etat__actions">${lienIg('Ouvrir Instagram')}</div></div></div>`,
    'instagram-ouvert': () => `<div class="etat etat--succes">${ico('check')}<div><strong>Message copié.</strong> Collez-le dans la conversation Instagram, puis envoyez-le. La boutique vous répond pour confirmer.<div class="etat__actions">${lienIg('Rouvrir Instagram')}</div></div></div>`,
    'copie-seule': () => `<div class="etat etat--succes">${ico('check')}<div><strong>Message copié.</strong> Ouvrez la conversation et collez-le.<div class="etat__actions">${lienIg('Ouvrir Instagram')}</div></div></div>`,
    retour: () => `<div class="etat etat--info">${ico('info')}<div><strong>Message envoyé ?</strong> La boutique vous confirme la disponibilité et le retrait dans Instagram. Tant qu’elle n’a pas répondu, rien n’est confirmé.<div class="etat__actions">${lienIg('Rouvrir Instagram')}<button type="button" class="btn btn--discret btn--sm" data-revoir-panier>Revoir ma commande</button></div></div></div>`,
    modifie: () => `<div class="etat etat--info">${ico('info')}<div>Message modifié : copiez-le de nouveau avant de l’envoyer.</div></div>`,
  };
  function etatEnvoi(nom) {
    etatEnvoiZone.dataset.etat = nom;
    etatEnvoiZone.innerHTML = MODELES[nom] ? MODELES[nom]() : '';
  }
  let attenteRetour = false;
  etatEnvoiZone.addEventListener('click', e => {
    if (e.target.closest('[data-revoir-panier]')) afficherEtape('panier');
    if (e.target.closest('[data-lien-manuel]')) attenteRetour = true;
  });

  let envoiEnCours = false;
  $('#btn-copier-ouvrir-ig').addEventListener('click', async e => {
    const bouton = e.currentTarget;
    if (envoiEnCours || !panier.length) return;
    envoiEnCours = true;
    bouton.setAttribute('aria-busy', 'true');
    etatEnvoi('copie');
    const copie = await copierTexte();
    if (!copie) {
      etatEnvoi('copie-impossible');
    } else {
      let fenetre = null;
      try { fenetre = window.open(DM_INSTAGRAM, '_blank'); } catch { fenetre = null; }
      if (fenetre) {
        try { fenetre.opener = null; } catch { /* déjà isolée */ }
        attenteRetour = true;
        etatEnvoi('instagram-ouvert');
      } else {
        etatEnvoi('fenetre-bloquee');
      }
    }
    bouton.removeAttribute('aria-busy');
    envoiEnCours = false;
  });

  $('#btn-copier-recap').addEventListener('click', async () => {
    const ok = await copierTexte();
    const fb = $('#recap-feedback');
    if (ok) {
      fb.classList.remove('is-hidden');
      clearTimeout(fb._minuterie);
      fb._minuterie = setTimeout(() => fb.classList.add('is-hidden'), 4000);
      etatEnvoi('copie-seule');
      annoncer('Message copié.');
    } else {
      fb.classList.add('is-hidden');
      etatEnvoi('copie-impossible');
    }
  });

  // Partage du texte (feuille de partage du téléphone) : seulement sur écran tactile qui sait partager du texte.
  const btnPartager = $('#btn-partager-texte');
  const partageDispo = typeof navigator.share === 'function'
    && (!navigator.canShare || navigator.canShare({ text: 'test' }))
    && matchMedia('(pointer: coarse)').matches;
  if (partageDispo) {
    btnPartager.classList.remove('is-hidden');
    btnPartager.addEventListener('click', async () => {
      const texte = zone.value;
      if (!texte) return;
      try {
        await navigator.share({ text: texte });
      } catch (err) {
        // Annulation volontaire : rien. Autre refus : repli sur la copie, résultat vérifié.
        if (!err || err.name !== 'AbortError') etatEnvoi((await copierTexte()) ? 'copie-seule' : 'copie-impossible');
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && attenteRetour && drawer.open && drawer.dataset.etape === 'message') {
      attenteRetour = false;
      etatEnvoi('retour');
    }
  });

  /* ---------- Synchronisation et reprise ---------- */
  addEventListener('storage', e => {
    if (e.key !== CLE_PANIER) return;
    let valeur = [];
    try { valeur = e.newValue ? JSON.parse(e.newValue) : []; } catch { valeur = []; }
    panier = normaliserPanier(valeur, ids, lots).lignes;
    rafraichir();
  });
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    panier = normaliserPanier(lirePanierStocke().valeur, ids, lots).lignes;
    rafraichir();
  });

  /* Glisser une pièce à la souris jusque dans la boîte (au doigt : toucher suffit, le glissé sert à défiler). */
  boites?.glisser($('#catalogue-grille'), (id, depuis) => ajouter(id, 1, depuis));
  rafraichir();
  /* Venu de l’accueil avec un trompe-l’œil choisi : la main le pose une fois la page prête. */
  const choisi = new URLSearchParams(location.search).get('avec');
  if (choisi && ids.has(choisi)) {
    history.replaceState(null, '', location.pathname);
    ouverture.then(() => { document.querySelector(`.produit-carte[data-id="${choisi}"]`)?.scrollIntoView({ block: 'center', behavior: 'instant' }); setTimeout(() => ajouter(choisi, 1), 250); });
  }
  if (location.hash === '#panier') {
    history.replaceState(null, '', location.pathname + location.search);
    ouvrirPanier(enteteBtn);
  }
}
