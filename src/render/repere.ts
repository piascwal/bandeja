import { px } from './primitives';

/** Ellipse au sol d'un pixel d'épaisseur, posée dans la perspective de la piste ; `plein` : un pixel sur `pas`. */
export function ellipse(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  c: string,
  pas = 1,
  phase = 0,
): void {
  const n = Math.max(8, Math.ceil(rx * 5));
  for (let i = 0; i < n; i++) {
    if (pas > 1 && Math.floor(i / 2) % pas !== 0) continue;
    const a = phase + (i / n) * Math.PI * 2;
    px(g, x + Math.cos(a) * rx, y + Math.sin(a) * ry, 1, 1, c);
  }
}

const APLATI = 0.42;
/** Temps (s) avant l'arrivée de la balle à partir duquel l'anneau se referme. */
const APPROCHE = 1.1;
const RAYON_MIN = 5;
const RAYON_LOIN = 20;

/**
 * Le repère de placement : une cible au sol là où la balle sera jouable, et un anneau qui se referme dessus
 * pendant qu'elle arrive. Quand les deux se touchent, c'est le moment de frapper. Discret si c'est au partenaire.
 */
export function reperePlacement(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  reste: number,
  aMoi: boolean,
): void {
  const vif = aMoi ? '#ffd35c' : '#dfe8ff';
  g.globalAlpha = aMoi ? 0.95 : 0.35;
  ellipse(g, x, y, RAYON_MIN, RAYON_MIN * APLATI, vif);
  px(g, x - 1, y, 3, 1, vif);
  px(g, x, y - 1, 1, 3, vif);
  if (aMoi && reste < APPROCHE) {
    const k = Math.max(0, reste / APPROCHE);
    const r = RAYON_MIN + (RAYON_LOIN - RAYON_MIN) * k;
    g.globalAlpha = 0.9 - 0.6 * k;
    ellipse(g, x, y, r, r * APLATI, k < 0.25 ? '#ffffff' : vif);
    ellipse(g, x, y + 1, r, r * APLATI, k < 0.25 ? '#ffffff' : vif);
  }
  g.globalAlpha = 1;
}
