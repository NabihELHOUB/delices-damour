// Chargement : la fraise se fait croquer au rythme de ce qui arrive (vraies images, trois bouchées).
// attente : ne rien montrer si tout est prêt avant ; mini : durée minimale une fois montrée ; limite : abandon.
export function croquer(boite, promesses, { attente = 350, mini = 0, limite = 8000 } = {}) {
  const vues = boite ? [...boite.querySelectorAll('img')] : []; let faits = 0, montre = 0, vu = 0;
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const avancer = async (cible) => { while (vu < cible && vu < vues.length - 1) { vu++; vues.forEach((v, k) => { v.style.visibility = k === vu ? 'visible' : 'hidden'; }); boite.animate([{ transform: 'none' }, { transform: 'scale(.93) rotate(-3deg)' }, { transform: 'none' }], { duration: 170 }); await pause(230); } };
  const total = Promise.all(promesses.map((p) => p.then(() => { faits++; if (montre) avancer(Math.floor(faits / promesses.length * (vues.length - 1))); })));
  const minuteur = setTimeout(() => { if (!boite) return; montre = performance.now(); boite.dataset.montre = ''; vues.forEach((v, k) => { v.style.visibility = k ? 'hidden' : 'visible'; }); }, attente);
  const trop = new Promise((_, non) => setTimeout(() => non(new Error('chargement trop long')), limite));
  return Promise.race([total, trop]).then(async () => { clearTimeout(minuteur); if (montre) { await pause(Math.max(0, mini - (performance.now() - montre))); await avancer(vues.length - 1); await pause(120); } })
    .finally(() => { clearTimeout(minuteur); if (boite) delete boite.dataset.montre; });
}
