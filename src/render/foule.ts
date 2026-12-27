import type { Vue } from './vue';

/** Largeur (px) d'une tranche de tribune qui se lève d'un bloc pendant la ola. */
const TRANCHE = 14;

/**
 * La foule : calme, elle remue à peine ; excitée, une ola parcourt la tribune et les flashs crépitent.
 * Deux images seulement (assis, debout), choisies tranche par tranche.
 */
export function dessineFoule(
  v: Vue,
  images: readonly [HTMLCanvasElement, HTMLCanvasElement],
  t: number,
  excite: number,
): void {
  const { g, W, K } = v;
  const haut = Math.min(images[0].height, Math.ceil(K.yF) + 6);
  if (excite <= 0.05) {
    g.drawImage(images[Math.floor(t * 0.7) % 5 === 0 ? 1 : 0], 0, 0);
    return;
  }
  g.drawImage(images[0], 0, 0);
  for (let x = 0; x < W; x += TRANCHE) {
    const vague = Math.sin(x * 0.035 - t * 9);
    if (vague < 0.2 - excite * 0.6) continue;
    const leve = Math.round(Math.max(0, vague) * 2 * excite);
    g.drawImage(images[1], x, 0, TRANCHE, haut, x, -leve, TRANCHE, haut);
  }
  // les flashs des photographes
  const n = Math.round(10 * excite);
  const top = Math.floor(t * 14);
  g.fillStyle = '#ffffff';
  for (let i = 0; i < n; i++) {
    const h = Math.abs(Math.sin((top + i * 37) * 12.9898) * 43758.5453);
    const x = Math.floor((h % 1) * W);
    const y = Math.floor(((h * 7.13) % 1) * (K.yF - 14));
    g.fillRect(x, y, 2, 2);
    g.fillRect(x - 1, y + 0.5, 4, 1);
  }
}
