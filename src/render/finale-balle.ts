import { clamp01, encre, garde, h, peint } from './finale-outils';
import { C } from './palette';
import { disque, px } from './primitives';

const TOURS = 16;
const CONTOUR = encre(C.contour);
const FEUTRE = ['#7f9c10', '#b4d61e', C.balle, '#f6ffa0'].map(encre);
const COUTURE = ['#a9b38a', '#ffffff'].map(encre);

/** La balle en gros plan (rayon r, px), ronde, ombrée, avec sa couture qui tourne (`tour` en radians). */
export function grosseBalle(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  tour: number,
): void {
  const ray = Math.max(2, Math.round(r));
  const n = ((Math.floor((tour / (Math.PI * 2)) * TOURS) % TOURS) + TOURS) % TOURS;
  const cv = garde(`balle:${ray}:${n}`, () => dessine(ray, (n / TOURS) * Math.PI * 2));
  g.drawImage(cv, Math.round(x) - ray - 1, Math.round(y) - ray - 1);
}

function dessine(r: number, a: number): HTMLCanvasElement {
  const t = 2 * r + 3;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return peint(t, t, (i, j) => {
    const nx = (i - r - 1) / (r + 0.3);
    const ny = (j - r - 1) / (r + 0.3);
    const d2 = nx * nx + ny * ny;
    if (d2 > 1) return Math.hypot(i - r - 1, j - r - 1) < r + 1.4 ? CONTOUR : 0;
    const nz = Math.sqrt(1 - d2);
    // la sphère tourne autour d'un axe un peu penché ; la couture est une seule courbe fermée, comme en vrai
    const x1 = nx * c + nz * s;
    const z1 = -nx * s + nz * c;
    const y2 = ny * 0.8 - z1 * 0.6;
    const z2 = ny * 0.6 + z1 * 0.8;
    const lumiere = -nx * 0.45 - ny * 0.62 + nz * 0.64;
    if (Math.abs(y2 * 0.55 + (x1 * x1 - z2 * z2)) < Math.max(0.13, 0.85 / r))
      return COUTURE[lumiere > 0.1 ? 1 : 0]!;
    return FEUTRE[lumiere < 0.05 ? 0 : lumiere < 0.42 ? 1 : lumiere < 0.93 ? 2 : 3]!;
  });
}

/** Les trois couches d'une flamme, de l'extérieur vers le cœur. */
export type Flamme = readonly [string, string, string];
export const FLAMMES: readonly Flamme[] = [
  ['#c8321a', '#ff9a2a', '#fff6c8'],
  ['#c8321a', '#ff9a2a', '#fff6c8'],
  ['#b8240c', '#ff7a1a', '#ffe9a0'],
  ['#3a50d8', '#7fb0ff', '#f0f8ff'],
  ['#c87a1a', '#ffd27a', '#fffbe8'],
  ['#c8561a', '#ffb04a', '#fff6c8'],
  ['#2a6ad0', '#8fe0ff', '#f4fdff'],
  ['#2a5ad0', '#4ac0ff', '#ffffff'],
];

/**
 * La comète : la balle et sa queue de feu. `pos(q)` donne sa place il y a q secondes ; la queue suit donc la
 * trajectoire, s'affine et vacille, et des étincelles s'en détachent.
 */
export function comete(
  g: CanvasRenderingContext2D,
  pos: (q: number) => readonly [number, number],
  r: number,
  t: number,
  f: Flamme,
  duree = 0.22,
): void {
  // assez de disques pour que la queue reste d'un seul tenant, même quand la balle file
  const [ax, ay] = pos(0);
  const [mx, my] = pos(duree / 2);
  const [zx, zy] = pos(duree);
  const n = Math.min(
    64,
    Math.max(16, Math.round((Math.hypot(mx - ax, my - ay) + Math.hypot(zx - mx, zy - my)) / 3)),
  );
  f.forEach((couleur, couche) => {
    const part = [1, 0.62, 0.34][couche]!;
    const large = [1.75, 1.3, 0.85][couche]!;
    for (let i = Math.floor(n * part); i >= 0; i--) {
      const k = i / (n * part);
      const [x, y] = pos(k * part * duree);
      const vacille = (h(i * 7 + couche * 31 + Math.floor(t * 24)) - 0.5) * r * 1.5 * k;
      const taille = Math.round(r * large * (1 - k) ** 0.75);
      if (taille < 1) px(g, x + vacille, y - vacille, 1, 1, couleur);
      else disque(g, x + vacille, y - vacille, taille, couleur);
    }
  });
  // des langues de feu se détachent de la queue
  for (let i = 0; i < 9; i++) {
    const vie = (t * (1.3 + h(i + 130)) + h(i + 140)) % 1;
    const [x, y] = pos((0.25 + vie * 0.95) * duree);
    const cote = (h(i + 150) - 0.5) * r * (1.6 + vie);
    const taille = Math.round(r * 0.5 * (1 - vie));
    if (taille > 0) disque(g, x + cote, y - cote, taille, f[vie < 0.4 ? 1 : 0]!);
  }
  for (let i = 0; i < 14; i++) {
    const vie = (t * (1.6 + h(i)) + h(i + 50)) % 1;
    const [x, y] = pos(vie * duree * 1.7);
    const ecart = r * (0.6 + vie * 2.2);
    g.globalAlpha = clamp01(1.4 - vie * 1.4);
    px(
      g,
      x + (h(i + 20) - 0.5) * 2 * ecart,
      y + (h(i + 90) - 0.5) * 2 * ecart,
      i % 4 ? 1 : 2,
      i % 4 ? 1 : 2,
      f[i % 3]!,
    );
  }
  g.globalAlpha = 1;
  grosseBalle(g, ax, ay, r, t * 16);
}
