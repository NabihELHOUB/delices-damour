// Lettrage de marque : chaque lettre légèrement tournée, comme sur les stories. Utilisé par le générateur (Node) et le navigateur.
export function lettres(txt, force = 1) {
  let s = 7, i = 0;
  const alea = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - 0.5; };
  return String(txt).split(/([^\S\u00a0]+)/).filter(Boolean).map((m) => (/^[^\S\u00a0]+$/.test(m) ? ' '
    : `<span class="mot">${[...m].map((c) => `<span class="l" style="--i:${i++};rotate:${(alea() * 7 * force).toFixed(1)}deg;translate:0 ${(alea() * 0.05 * force).toFixed(3)}em">${c}</span>`).join('')}</span>`)).join('');
}
export const lettrage = (txt, force = 1) => `<span class="sr-only">${txt}</span><span aria-hidden="true">${lettres(txt, force)}</span>`;
