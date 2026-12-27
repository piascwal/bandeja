import type { FinaleSuper } from './finale-super';
import { anneau, canvas } from './primitives';
import type { Vue } from './vue';

/**
 * Les scènes de super coup se dessinent sur une petite toile, un pixel par gros pixel du décor, puis on la pose
 * sur l'image : tout y est donc en vrai pixel art, même ce qui tourne ou grossit, et ça coûte peu.
 */
let toile: { cv: HTMLCanvasElement; c: CanvasRenderingContext2D } | null = null;

/** Dessine une scène, vue à travers un iris de rayon `r` centré en (x, y) : hors de l'iris, on voit le jeu. Sans `montre`, elle reste hors écran. */
export function surToile(
  v: Vue,
  f: FinaleSuper,
  iris: { x: number; y: number; r: number; c: string },
  scene: (v: Vue, f: FinaleSuper) => void,
  montre = true,
): void {
  const { g, W, H } = v;
  if (iris.r <= 0) return;
  if (!toile || toile.cv.width !== W || toile.cv.height !== H) {
    const [cv, c] = canvas(W, H);
    toile = { cv, c };
  }
  const { cv, c } = toile;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, W, H);
  c.save();
  scene({ ...v, g: c }, f);
  c.restore();
  c.globalAlpha = 1;
  const partout = Math.hypot(Math.max(iris.x, W - iris.x), Math.max(iris.y, H - iris.y));
  if (iris.r < partout) {
    const r = Math.round(iris.r);
    // un disque découpé ligne par ligne : son bord est fait de pixels
    c.globalCompositeOperation = 'destination-in';
    c.beginPath();
    for (let dy = -r; dy <= r; dy++) {
      const l = Math.floor(Math.sqrt(r * r - dy * dy));
      c.rect(Math.round(iris.x) - l, Math.round(iris.y) + dy, l * 2 + 1, 1);
    }
    c.fill();
    c.globalCompositeOperation = 'source-over';
    anneau(c, iris.x, iris.y, r, '#ffffff', 1, 2);
    anneau(c, iris.x, iris.y, Math.max(1, r - 2), iris.c, 1, 3);
  }
  if (montre) g.drawImage(cv, 0, 0);
}
