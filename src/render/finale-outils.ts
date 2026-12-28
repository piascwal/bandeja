import { canvas } from './primitives';

/** Un nombre pseudo-aléatoire entre 0 et 1, toujours le même pour le même n. */
export const h = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

/** Départ et arrivée en douceur. */
export const lisse = (x: number): number => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};

/** Départ vif, arrivée en douceur. */
export const freine = (x: number): number => 1 - (1 - clamp01(x)) ** 3;

/** Un mélange de deux couleurs #rrggbb. */
export function melange(a: string, b: string, k: number): string {
  const x = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  const m = (i: number) => Math.round(x(a, i) + (x(b, i) - x(a, i)) * k);
  return `rgb(${m(0)},${m(1)},${m(2)})`;
}

/** Le même mélange, au format #rrggbb. */
export function melangeHex(a: string, b: string, k: number): string {
  const x = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round(x(a, i) + (x(b, i) - x(a, i)) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Le seuil de tramage (0 → 1) d'un pixel : il remplace les dégradés lisses par deux couleurs mêlées. */
export const trame = (x: number, y: number): number => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;

/** Une couleur #rrggbb telle qu'on l'écrit dans une image (ABGR, opaque). */
export const encre = (c: string): number =>
  (0xff000000 |
    (parseInt(c.slice(5, 7), 16) << 16) |
    (parseInt(c.slice(3, 5), 16) << 8) |
    parseInt(c.slice(1, 3), 16)) >>>
  0;

const au = (x: number, y: number, periode: number): number => {
  const px = periode ? ((x % periode) + periode) % periode : x;
  const n = Math.imul(px | 0, 374761393) + Math.imul(y | 0, 668265263);
  const m = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((m ^ (m >>> 16)) >>> 0) / 4294967296;
};

/** Bruit doux (0 → 1) ; `periode` : il se raccorde sur lui-même en x au bout de ce nombre de cases. */
export function bruit(x: number, y: number, periode = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = lisse(x - ix);
  const v = lisse(y - iy);
  const a = au(ix, iy, periode) * (1 - u) + au(ix + 1, iy, periode) * u;
  const b = au(ix, iy + 1, periode) * (1 - u) + au(ix + 1, iy + 1, periode) * u;
  return a * (1 - v) + b * v;
}

/** Bruit à trois octaves : nuages, reliefs, roches. */
export const relief = (x: number, y: number, periode = 0): number =>
  bruit(x, y, periode) * 0.55 +
  bruit(x * 2 + 17, y * 2 + 9, periode * 2) * 0.3 +
  bruit(x * 4 + 31, y * 4 + 5, periode * 4) * 0.15;

const images = new Map<string, HTMLCanvasElement>();
/** Au-delà, on oublie les images les plus anciennes (l'écran a changé de taille, par exemple). */
const MAX_IMAGES = 1200;

/** Un décor calculé une seule fois : `cle` doit dire tout ce dont il dépend (nom, taille). */
export function garde(cle: string, fabrique: () => HTMLCanvasElement): HTMLCanvasElement {
  const deja = images.get(cle);
  if (deja) return deja;
  if (images.size >= MAX_IMAGES) images.delete(images.keys().next().value!);
  const cv = fabrique();
  images.set(cle, cv);
  return cv;
}

/** Une image peinte pixel par pixel : `couleur` renvoie l'encre du pixel, 0 pour le laisser transparent. */
export function peint(w: number, haut: number, couleur: (x: number, y: number) => number): HTMLCanvasElement {
  const [cv, c] = canvas(w, haut);
  const img = c.createImageData(w, haut);
  const pixels = new Uint32Array(img.data.buffer);
  for (let y = 0; y < haut; y++) for (let x = 0; x < w; x++) pixels[y * w + x] = couleur(x, y);
  c.putImageData(img, 0, 0);
  return cv;
}

/** Un dessin écrit en lettres : une chaîne par ligne, une lettre par couleur, l'espace est transparent. */
export function motif(
  cle: string,
  lignes: readonly string[],
  palette: Record<string, string>,
): HTMLCanvasElement {
  return garde(`motif:${cle}`, () => {
    const w = Math.max(...lignes.map((l) => l.length));
    return peint(w, lignes.length, (x, y) => {
      const c = palette[lignes[y]![x] ?? ' '];
      return c ? encre(c) : 0;
    });
  });
}

/** Un décalage tremblant (px entiers) qui dépend de l'heure : le même à la même heure, donc rejouable. */
export const tremble = (t: number, force: number): [number, number] => [
  Math.round((h(Math.floor(t * 45)) - 0.5) * 2 * force),
  Math.round((h(Math.floor(t * 45) + 5) - 0.5) * 2 * force),
];

/**
 * Patine un dessin fait d'aplats : arête éclairée en haut, ombre à droite et en bas, matière tramée. `force` règle
 * le grain. C'est ce qui donne du volume aux bâtiments et aux rochers.
 */
export function patine(
  cle: string,
  w: number,
  haut: number,
  dessin: (c: CanvasRenderingContext2D) => void,
  force = 1,
): HTMLCanvasElement {
  return garde(`patine:${cle}:${w}:${haut}`, () => {
    const [cv, c] = canvas(w, haut);
    dessin(c);
    const img = c.getImageData(0, 0, w, haut);
    const d = img.data;
    const vide = (x: number, y: number) =>
      x < 0 || y < 0 || x >= w || y >= haut || d[(y * w + x) * 4 + 3]! < 128;
    const bord = new Float32Array(w * haut);
    for (let y = 0; y < haut; y++)
      for (let x = 0; x < w; x++)
        bord[y * w + x] = vide(x, y - 1)
          ? 0.22
          : vide(x + 1, y)
            ? -0.24
            : vide(x, y + 1)
              ? -0.2
              : vide(x - 1, y)
                ? 0.1
                : 0;
    for (let y = 0; y < haut; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3]! < 128) {
          d[i + 3] = 0;
          continue;
        }
        d[i + 3] = 255;
        const grain = relief(x / 7, y / 5) - 0.5 + (trame(x, y) - 0.5) * 0.35;
        // trois paliers seulement : la palette reste courte
        const k = 1 + bord[y * w + x]! + Math.round(grain * 5) * 0.045 * force;
        for (let n = 0; n < 3; n++) d[i + n] = Math.min(255, d[i + n]! * k);
      }
    c.putImageData(img, 0, 0);
    return cv;
  });
}
