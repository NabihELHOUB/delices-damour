// Teaser « Psst… » (nouveauté à venir) : un bouton, une petite bulle, rien d’autre. Aucun lien, aucun envoi, aucune donnée.
// Motif « disclosure » : aria-expanded + aria-controls ; Échap ferme et rend le focus ; clic ou focus ailleurs referme.
for (const racine of document.querySelectorAll('[data-psst]')) {
  const btn = racine.querySelector('[data-psst-btn]');
  const bulle = btn && document.getElementById(btn.getAttribute('aria-controls'));
  if (!bulle) continue;
  const ouvert = () => btn.getAttribute('aria-expanded') === 'true';
  const regler = (o) => { btn.setAttribute('aria-expanded', String(o)); bulle.hidden = !o; };
  btn.addEventListener('click', () => regler(!ouvert()));
  // Échap dans le teaser : on ne ferme que la bulle (pas le menu qui la contient), puis le focus revient au bouton.
  racine.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ouvert()) { e.stopPropagation(); regler(false); btn.focus(); } });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !ouvert()) return;
    regler(false);
    if (document.activeElement === document.body) btn.focus();
  });
  document.addEventListener('pointerdown', (e) => { if (ouvert() && !racine.contains(e.target)) regler(false); });
  racine.addEventListener('focusout', (e) => { if (ouvert() && e.relatedTarget && !racine.contains(e.relatedTarget)) regler(false); });
}
