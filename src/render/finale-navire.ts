import { patine } from './finale-outils';
import { px } from './primitives';

/**
 * Les décors de la scène du Titanic : le paquebot (dessiné une fois dans une image, puis découpé et incliné
 * en deux morceaux) et l'iceberg. Le repère du navire : sa poupe à gauche, sa ligne de flottaison en y = 0.
 */
export interface Navire {
  img: HTMLCanvasElement;
  /** longueur, hauteur au-dessus de l'eau (pixels) et part sous l'eau */
  L: number;
  haut: number;
  tirant: number;
}

let memo: Navire | null = null;

/** Le paquebot : coque noire à bande rouge, quatre cheminées jaunes, ponts blancs éclairés, deux mâts. */
export function navire(W: number): Navire {
  const L = Math.round(W * 0.46);
  if (memo && memo.L === L) return memo;
  const haut = Math.ceil(L * 0.43) + 2;
  const tirant = Math.ceil(L * 0.05) + 1;
  const img = patine('navire', L + 2, haut + tirant, (g) => peintNavire(g, L, haut, tirant), 0.8);
  memo = { img, L, haut, tirant };
  return memo;
}

function peintNavire(g: CanvasRenderingContext2D, L: number, haut: number, tirant: number): void {
  g.translate(0, haut);
  const f = (k: number) => Math.round(k * L);
  // la coque, puis la peinture rouge sous la flottaison
  const coque = new Path2D();
  coque.moveTo(0, -f(0.11));
  coque.lineTo(f(0.9), -f(0.11));
  coque.lineTo(L, -f(0.15));
  coque.lineTo(f(0.965), 0);
  coque.lineTo(f(0.93), tirant);
  coque.lineTo(f(0.05), tirant);
  coque.lineTo(0, -f(0.03));
  coque.closePath();
  g.fillStyle = '#10131c';
  g.fill(coque);
  g.save();
  g.clip(coque);
  px(g, 0, 0, L, tirant, '#9a2a1a');
  g.restore();
  px(g, f(0.02), -f(0.105), f(0.9), 2, '#e9e9e9');
  for (let x = f(0.06); x < f(0.9); x += 5) {
    px(g, x, -f(0.075), 1, 1, '#ffd27a');
    px(g, x + 2, -f(0.045), 1, 1, '#ffd27a');
  }
  // les ponts : de plus en plus étroits, fenêtres allumées
  for (const [x0, x1, haute, basse] of [
    [0.16, 0.8, 0.17, 0.11],
    [0.21, 0.74, 0.22, 0.17],
    [0.3, 0.66, 0.26, 0.22],
  ] as [number, number, number, number][]) {
    px(g, f(x0), -f(haute), f(x1 - x0), f(haute - basse), '#efe8d8');
    px(g, f(x0), -f(haute), f(x1 - x0), 1, '#ffffff');
    px(g, f(x0), -f(basse) - 1, f(x1 - x0), 1, '#b8ab90');
    for (let x = f(x0) + 3; x < f(x1) - 2; x += 4) px(g, x, -f(haute) + 3, 1, 2, '#ffd27a');
  }
  // les quatre cheminées, légèrement penchées vers l'arrière, noires au sommet
  for (const c of [0.3, 0.42, 0.54, 0.66]) {
    const w = Math.max(5, f(0.05));
    const x = f(c) - Math.round(w / 2);
    for (let y = 0; y < f(0.15); y++) {
      const dec = Math.round(y * 0.08);
      px(g, x - dec, -f(0.26) - y, w, 1, y > f(0.12) ? '#0c0c10' : '#d9a441');
      if (y <= f(0.12)) {
        px(g, x - dec, -f(0.26) - y, 1, 1, '#f0c66a');
        px(g, x - dec + w - 2, -f(0.26) - y, 2, 1, '#a97a22');
      }
    }
  }
  // les mâts, avec la hune de veille
  px(g, f(0.85), -f(0.32), 1, f(0.21), '#cfcfcf');
  px(g, f(0.85) - 1, -f(0.27), 3, 2, '#8a8a99');
  px(g, f(0.12), -f(0.25), 1, f(0.14), '#cfcfcf');
  // les haubans et le grand pavois d'ampoules, d'un mât à l'autre
  for (let i = 0; i < 40; i++) {
    const k = i / 39;
    const y =
      -f(0.32) + f(0.07) * (1 - k) - Math.sin(k * Math.PI) * -f(0.02) - Math.sin(k * Math.PI) * f(0.14);
    if (i % 2) px(g, f(0.12) + (f(0.85) - f(0.12)) * k, y, 1, 1, i % 4 === 1 ? '#ffe9a8' : '#ff9a6a');
  }
  // les canots de sauvetage
  for (let x = 0.24; x < 0.72; x += 0.07) px(g, f(x), -f(0.225), f(0.045), 2, '#ffffff');
}

/** Le contour déchiré de la coque par où elle se casse : x (relatif à la cassure) selon la hauteur y. */
export function dechirure(y: number, L: number): number {
  return Math.round(Math.sin(y * 0.9) * 0.012 * L + (Math.floor(y / 4) % 2 ? 0.01 * L : -0.01 * L));
}

/** Le chemin de découpe d'une moitié du navire, de part et d'autre de la cassure en `xb` (repère de l'image). */
export function moitie(n: Navire, xb: number, cote: 'poupe' | 'proue'): Path2D {
  const p = new Path2D();
  const bas = n.tirant + 2;
  const haut = n.haut + 2;
  const loin = cote === 'poupe' ? -4 : n.L + 6;
  p.moveTo(loin, -haut);
  for (let y = -haut; y <= bas; y += 3) p.lineTo(xb + dechirure(y, n.L), y);
  p.lineTo(loin, bas);
  p.closePath();
  return p;
}

/** L'iceberg : arêtes de glace éclairées par la lune, crevasses bleues, et sa masse sous l'eau. (cx, base) au pied. */
export function glacon(g: CanvasRenderingContext2D, W: number, H: number, cx: number, base: number): void {
  const l = Math.round(W * 0.36);
  const haut = Math.round(H * 0.36);
  const pied = Math.round(H * 0.16);
  const poly = (c: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], col: string) => {
    c.fillStyle = col;
    c.beginPath();
    pts.forEach(([x, y]) => c.lineTo(l / 2 + x * l, haut + y * haut));
    c.fill();
  };
  const dessus = patine(
    'glacon',
    l,
    haut,
    (c) => {
      poly(
        c,
        [
          [-0.4, 0],
          [-0.33, -0.2],
          [-0.24, -0.34],
          [-0.17, -0.58],
          [-0.08, -0.72],
          [0, -1],
          [0.07, -0.8],
          [0.15, -0.66],
          [0.2, -0.42],
          [0.3, -0.26],
          [0.4, 0],
        ],
        '#cfe6f8',
      );
      poly(
        c,
        [
          [-0.33, -0.2],
          [-0.24, -0.34],
          [-0.17, -0.58],
          [-0.13, -0.3],
          [-0.2, 0],
          [-0.4, 0],
        ],
        '#eef8ff',
      );
      poly(
        c,
        [
          [-0.08, -0.72],
          [0, -1],
          [0.01, -0.5],
          [-0.06, 0],
          [-0.2, 0],
          [-0.13, -0.3],
        ],
        '#ffffff',
      );
      poly(
        c,
        [
          [0, -1],
          [0.07, -0.8],
          [0.15, -0.66],
          [0.11, -0.3],
          [0.18, 0],
          [0.04, 0],
          [0.01, -0.5],
        ],
        '#9cc4e0',
      );
      poly(
        c,
        [
          [0.15, -0.66],
          [0.2, -0.42],
          [0.3, -0.26],
          [0.4, 0],
          [0.18, 0],
          [0.11, -0.3],
        ],
        '#6f9cc4',
      );
      poly(
        c,
        [
          [-0.13, -0.3],
          [-0.1, -0.12],
          [-0.13, 0],
          [-0.17, 0],
        ],
        '#7fb4dc',
      );
      poly(
        c,
        [
          [0.24, -0.2],
          [0.27, -0.08],
          [0.25, 0],
          [0.22, 0],
        ],
        '#4a78a8',
      );
    },
    1.4,
  );
  g.drawImage(dessus, Math.round(cx - l / 2), base - haut);
  const dessous = patine('glacon-pied', l, pied, (c) => {
    c.fillStyle = '#2a6a98';
    c.beginPath();
    for (const [x, y] of [
      [0.05, 0],
      [0.16, 0.6],
      [0.36, 0.95],
      [0.62, 0.8],
      [0.84, 0.35],
      [0.96, 0],
    ] as const)
      c.lineTo(x * l, y * pied);
    c.fill();
  });
  g.globalAlpha = 0.55;
  g.drawImage(dessous, Math.round(cx - l / 2), base);
  g.globalAlpha = 1;
}
