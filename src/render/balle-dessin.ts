import { px } from './primitives';
import { C } from './palette';

/** La balle, 5 px, avec son contour : assez grosse pour la suivre des yeux sur un téléphone. */
const LIGNES: readonly [number, number][] = [
  [-1, 3],
  [-2, 5],
  [-2, 5],
  [-2, 5],
  [-1, 3],
];

/** Dessine la balle ; `tour` (rad) fait tourner sa couture. */
export function sprite(g: CanvasRenderingContext2D, x: number, y: number, tour: number): void {
  LIGNES.forEach(([dx, w], i) => {
    px(g, x + dx - 1, y - 2 + i, w + 2, 1, C.contour);
  });
  px(g, x - 1, y - 3, 3, 1, C.contour);
  px(g, x - 1, y + 3, 3, 1, C.contour);
  LIGNES.forEach(([dx, w], i) => px(g, x + dx, y - 2 + i, w, 1, i > 3 ? '#a8c81c' : C.balle));
  px(g, x + 2, y, 1, 2, '#a8c81c');
  px(g, x - 1, y - 2, 2, 1, '#fbffd8');
  px(g, x - 2, y - 1, 1, 1, '#fbffd8');
  const c = Math.cos(tour);
  const s = Math.sin(tour);
  px(g, x + Math.round(c * 1.2), y + Math.round(s * 1.2), 1, 1, '#ffffff');
}

/** Un ruban continu entre des points de l'écran, qui s'affine vers la queue. */
export function ruban(
  g: CanvasRenderingContext2D,
  pts: readonly (readonly [number, number])[],
  epais: number,
  opacite: number,
  couleur: (t: number) => string,
): void {
  const n = pts.length;
  for (let i = 1; i < n; i++) {
    const [x0, y0] = pts[i - 1]!;
    const [x1, y1] = pts[i]!;
    const t = i / n;
    const pas = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    const e = Math.max(1, Math.round(epais * t));
    g.globalAlpha = opacite * t;
    g.fillStyle = couleur(t);
    for (let k = 0; k < pas; k++) {
      const p = k / pas;
      g.fillRect(Math.round(x0 + (x1 - x0) * p - e / 2), Math.round(y0 + (y1 - y0) * p - e / 2), e, e);
    }
  }
  g.globalAlpha = 1;
}
