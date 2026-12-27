import { comete, FLAMMES } from './finale-balle';
import { degrade, espace, nuage } from './finale-ciel';
import { anneauChoc } from './finale-feu';
import { clamp01, freine, h, lisse, tremble } from './finale-outils';
import { ASCENSION_FIN_S, CHOC_S, type FinaleSuper } from './finale-super';
import { px } from './primitives';
import type { Vue } from './vue';

/** Du bleu du stade au noir de l'espace, de haut en bas. */
const CIEL = ['#02030a', '#070b26', '#101a52', '#1c3a9a', '#2f6ee0', '#5fb0ff', '#a8dcff'];

/**
 * La MONTÉE : la caméra suit la balle qui perce les nuages. Le stade rapetisse, le mur du son claque, le ciel
 * noircit, l'arrondi de la Terre apparaît ; puis la balle distance la caméra.
 */
export function ascension(v: Vue, f: FinaleSuper): void {
  const { g, W, H } = v;
  const p = clamp01((f.t - CHOC_S) / (ASCENSION_FIN_S - CHOC_S));
  const [sx, sy] = tremble(f.t, 1.5 + 2 * p);
  g.translate(sx, sy);
  const haut = H * 4;
  const monte = p * p * 0.45 + p * 0.55;
  g.drawImage(degrade(W + 8, haut + 8, CIEL), -4, Math.round(-(haut - H) * (1 - monte)) - 4);
  if (p > 0.5) {
    g.globalAlpha = clamp01((p - 0.5) * 2.4);
    espace(g, W, H, f.t);
    g.globalAlpha = 1;
  }
  // l'arrondi de la Terre, qui se dessine en bas
  if (p > 0.45) {
    const k = lisse((p - 0.45) / 0.55);
    const R = W * (1.7 - 0.7 * k);
    for (const [e, c] of [
      [10, '#2a5ad8'],
      [5, '#7fc0ff'],
      [0, '#1c4eb0'],
    ] as const) {
      g.globalAlpha = k * (e ? 0.45 : 1);
      g.fillStyle = c;
      g.beginPath();
      g.arc(W / 2, H * (0.98 - 0.1 * k) + R, R + e, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  stade(g, W, H, f.x, p);
  // les nuages, d'autant plus rapides qu'ils sont proches
  for (let i = 0; i < 15; i++) {
    const proche = 0.5 + h(i + 3);
    const y = H * 0.35 + (monte * 2.6 - 0.12 - (i / 15) * 1.25) * H * 1.9 * proche;
    if (y < -50 || y > H + 50) continue;
    nuage(g, ((h(i * 5 + 1) * 1.2 + i * 0.37) % 1.1) * W, y, 40 + proche * 60, i % 5);
  }
  // les traits de vitesse
  for (let i = 0; i < 26; i++) {
    const y = ((f.t * (700 + 500 * h(i + 9)) + h(i) * 400) % (H + 80)) - 60;
    g.globalAlpha = 0.25 + 0.45 * h(i + 70);
    px(g, h(i + 40) * W, y, i % 5 ? 1 : 2, 16 + h(i + 3) * 34, '#ffffff');
  }
  g.globalAlpha = 1;
  // la balle : au centre de l'image, penchée du côté où elle partait ; à la fin elle file
  const depart = Math.max(W * 0.25, Math.min(W * 0.75, f.x));
  const fuite = clamp01((p - 0.82) / 0.18) ** 2;
  const bx = depart + (W / 2 + f.cap * W * 0.12 - depart) * lisse(p * 1.4) + f.cap * fuite * 60;
  const by = H * (0.95 - 0.52 * freine(p * 2)) - fuite * H * 0.75;
  // le mur du son
  const son = (p - 0.28) / 0.3;
  if (son > 0 && son < 1) {
    anneauChoc(g, bx, by + 14 + son * 40, 10 + freine(son) * 95, 0.28, son, '#ffffff', 5);
    anneauChoc(g, bx, by + 18 + son * 55, 6 + freine(son) * 60, 0.28, son, '#bfe2ff', 4);
  }
  comete(
    g,
    (q) => [bx - f.cap * q * 190, by + q * H * 2.3],
    8 - 3 * fuite,
    f.t,
    FLAMMES[f.variante] ?? FLAMMES[1]!,
    0.24,
  );
  if (son > -0.05 && son < 0.12) {
    g.globalAlpha = 0.7;
    px(g, -4, -4, W + 8, H + 8, '#ffffff');
    g.globalAlpha = 1;
  }
}

/** Le stade vu du ciel, qui rapetisse : la piste bleue, ses gradins, la ville autour. */
function stade(g: CanvasRenderingContext2D, W: number, H: number, x0: number, p: number): void {
  const k = p / 0.34;
  if (k >= 1) return;
  const e = 5.5 * (1 - k) ** 2 + 0.35;
  const y = H * (0.86 + 0.06 * k);
  const x = x0 + (W / 2 - x0) * k * 0.4;
  g.save();
  g.translate(Math.round(x), Math.round(y + k * k * H * 0.35));
  g.scale(e, e);
  px(g, -500, -18, 1000, 90, '#2c7a44');
  for (let i = 0; i < 90; i++) {
    const bx = Math.round((h(i + 11) - 0.5) * 620);
    if (Math.abs(bx) < 40) continue;
    const by = Math.round(h(i + 61) * 50) - 14;
    px(g, bx, by, 9, 6, i % 3 ? '#c8ccd8' : '#e0b48a');
    px(g, bx, by + 6, 9, 3, '#70788c');
  }
  px(g, -34, -17, 68, 34, '#3a3f58');
  px(g, -31, -14, 62, 28, '#5a4a6a');
  for (let i = 0; i < 70; i++)
    px(
      g,
      Math.round((h(i) - 0.5) * 58),
      Math.round((h(i + 100) - 0.5) * 25),
      1,
      1,
      ['#ff5a6a', '#ffd35c', '#5ab0ff'][i % 3]!,
    );
  px(g, -21, -9, 42, 18, '#2a6be0');
  px(g, -21, -9, 42, 1, '#ffffff');
  px(g, -21, 8, 42, 1, '#ffffff');
  px(g, 0, -9, 1, 18, '#ffffff');
  px(g, -14, 0, 28, 1, '#ffffff');
  g.restore();
}
