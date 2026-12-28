import { degrade, nuage } from './finale-ciel';
import { bruit, encre, garde, h, patine, peint, relief, trame } from './finale-outils';
import { disque, px } from './primitives';

const PIERRE = ['#6a3f24', '#96602c', '#c08a40', '#deb060', '#f2d088', '#fff0b8'].map(encre);
const RAYURE = ['#1f3f5c', '#2f5f80', '#4a86a0', '#74aab4', '#9cc8c4', '#c4e4d8'].map(encre);
const ton = (l: number): number => Math.max(0, Math.min(5, Math.floor(l * 6)));

/** Les pyramides de Gizeh, assises de pierre et face à l'ombre ; la plus grande garde sa pointe de calcaire. */
function pyramides(W: number, H: number): HTMLCanvasElement {
  const liste = [
    [0.62, 0.4],
    [0.82, 0.3],
    [0.96, 0.18],
  ] as const;
  const haut = Math.round(H * 0.4);
  return garde(`pyramides:${W}:${H}`, () =>
    peint(W, haut, (x, y) => {
      for (const [fx, fh] of [...liste].reverse()) {
        const ht = H * fh;
        const s = y - (haut - ht);
        const dx = x - fx * W;
        if (s < 0 || Math.abs(dx) > s * 1.25) continue;
        const pointe = fh > 0.35 && s < ht * 0.2 + (bruit(x / 3, 1) - 0.5) * 5;
        const joint = s % 4 < 1 ? -0.12 : 0;
        const arete = dx > s * 0.3;
        return PIERRE[
          ton(
            (arete ? 0.3 : 0.62) +
              joint +
              (pointe ? 0.24 : 0) +
              (relief(x / 6, y / 3) - 0.5) * 0.3 +
              (trame(x, y) - 0.5) * 0.14,
          )
        ]!;
      }
      return 0;
    }),
  );
}

/** Les dunes du premier plan, ridées par le vent. */
function dunes(W: number, ht: number): HTMLCanvasElement {
  return garde(`dunes:${W}:${ht}`, () =>
    peint(W, ht, (x, y) => {
      const crete = 5 + Math.sin(x / 57) * 4;
      if (y < crete) return y > crete - 3 - Math.sin(x / 31) * 3 ? PIERRE[3]! : 0;
      const k = y / ht;
      const ride = Math.sin(y * (1.6 - k) + Math.sin(x / 26) * 3 + x / 40) * 0.1;
      return PIERRE[
        ton(0.74 - k * 0.24 + ride + (relief(x / 30, y / 6) - 0.5) * 0.3 + (trame(x, y) - 0.5) * 0.16)
      ]!;
    }),
  );
}

export function decorDesert(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  sol: number,
  t: number,
  dx = 0,
): void {
  g.drawImage(degrade(W + 40, sol + 20, ['#1c4c9c', '#3a7cc8', '#84b4d0', '#f0cc98', '#ffb868']), -20, -14);
  for (const [r, c, a] of [
    [40, '#fff0b8', 0.22],
    [27, '#fff0b8', 0.4],
    [17, '#fffbe4', 1],
  ] as const) {
    g.globalAlpha = a;
    disque(g, W * 0.84, H * 0.2, r, c);
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 3; i++)
    nuage(g, W * [0.1, 0.24, 0.72][i]! + t * 5, H * (0.12 + 0.1 * h(i)), 46, i, [
      '#fff4dc',
      '#f4d8b8',
      '#d8b0a0',
    ]);
  g.drawImage(pyramides(W, H), Math.round(-dx), sol - Math.round(H * 0.4) + 4);
  g.drawImage(dunes(W + 40, H - sol + 30), -20, sol - 6);
}

/** Le Sphinx de profil, couché : corps de lion, pattes étendues, némès rayé, nez intact. Regarde à droite. */
export const SPHINX_PROFIL = { w: 240, h: 150, visage: [212, 42] as const };
type Points = readonly (readonly [number, number])[];
const CORPS: Points = [[5, 0], [3, 18], [8, 38], [22, 54], [42, 61], [66, 57], [96, 54], [126, 60], [150, 72], [176, 80], [194, 64], [196, 40], [198, 17], [228, 17], [236, 13], [238, 0]]; // prettier-ignore
const NEMES: Points = [[158, 130], [166, 141], [180, 146], [194, 143], [201, 136], [200, 122], [194, 104], [196, 84], [200, 60], [184, 54], [164, 58], [144, 74], [146, 98], [151, 116]]; // prettier-ignore
const VISAGE: Points = [[192, 138], [202, 136], [205, 128], [208, 124], [206, 120], [214, 110], [213, 107], [208, 106], [210, 102], [207, 100], [209, 97], [206, 94], [208, 88], [204, 83], [196, 82], [188, 90], [186, 112], [188, 130]]; // prettier-ignore

export function profilSphinx(): HTMLCanvasElement {
  const { w, h: ht } = SPHINX_PROFIL;
  return patine('sphinx', w, ht, (c) => sculpte(c, ht), 1.6);
}

function sculpte(c: CanvasRenderingContext2D, ht: number): void {
  const chemin = (pts: Points) => {
    c.beginPath();
    for (const [x, y] of pts) c.lineTo(x, ht - y);
    c.closePath();
  };
  const taille = (pts: Points, detail: () => void) => {
    c.save();
    chemin(pts);
    c.clip();
    detail();
    c.restore();
  };
  const ovale = (x: number, y: number, rx: number, ry: number, col: string) => {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, ht - y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  };
  // le corps, taillé dans la roche : des strates, plus sombres vers le bas
  taille(CORPS, () => {
    px(c, 0, 0, 240, ht, '#d6a652');
    px(c, 0, ht - 26, 240, 26, '#c08a40');
    ovale(110, 46, 70, 16, '#e2b768'); // le flanc éclairé
    ovale(176, 40, 24, 40, '#e2b768'); // l'épaule
    ovale(44, 26, 41, 35, '#a8743a'); // le pli de la cuisse...
    ovale(41, 27, 38, 33, '#dcb060'); // ... et la cuisse
    ovale(36, 36, 24, 18, '#ecc67c');
    ovale(66, 5, 26, 9, '#a8743a');
    ovale(66, 5, 24, 7, '#e2b768'); // la patte arrière
    px(c, 180, ht - 18, 60, 2, '#a8743a');
    ovale(214, 9, 26, 7, '#ecc67c'); // la patte avant
    for (const x of [224, 229, 234]) px(c, x, ht - 11, 1, 9, '#8a5a2c');
    for (let y = 8; y < 76; y += 9)
      for (let x = 0; x < 200; x++)
        if (h(x * 0.13 + y) > 0.24) px(c, x, ht - y - Math.sin(x / 19 + y) * 2.4, 1, 1, '#b07c3a');
  });
  taille(NEMES, () => {
    // les rayures rayonnent depuis le front et retombent sur l'épaule
    for (let y = 0; y < ht; y++)
      for (let x = 140; x < 204; x++) {
        const k = Math.floor((ht - y + (200 - x) * 0.55) / 5) % 2;
        px(c, x, y, 1, 1, k ? '#4a86a0' : '#ecc67c');
      }
    c.globalAlpha = 0.35;
    ovale(146, 92, 14, 52, '#3a2010');
    c.globalAlpha = 1;
  });
  taille(VISAGE, () => {
    px(c, 180, 0, 40, ht, '#f0cf8c');
    ovale(198, 108, 7, 8, '#fae2a8'); // la pommette
    px(c, 186, ht - 139, 20, 5, '#c08a40'); // le bandeau
    px(c, 186, ht - 92, 12, 12, '#d6a652'); // la mâchoire à l'ombre
  });
  ovale(190, 110, 3, 6, '#d6a652'); // l'oreille
  ovale(190, 110, 1, 3, '#96602c');
  px(c, 199, ht - 126, 9, 2, '#7a4a24'); // le sourcil
  px(c, 200, ht - 121, 6, 4, '#fff6e0');
  px(c, 203, ht - 121, 3, 4, '#241408');
  px(c, 192, ht - 118, 8, 2, '#2f5f80'); // le khôl
  px(c, 209, ht - 109, 3, 2, '#96602c'); // la narine
  px(c, 203, ht - 100, 6, 1, '#7a4a24'); // la bouche
  px(c, 194, ht - 148, 4, 10, '#ecc67c'); // le cobra du front
  px(c, 195, ht - 149, 5, 3, '#deb060');
}

/** La tête de face, sculptée : coiffe rayée, bandeau, joues, menton. Origine au centre (95, 100). */
export const TETE = { w: 190, h: 160, x: 95, y: 98 };
export function teteSphinx(): HTMLCanvasElement {
  return garde('sphinx-tete', () =>
    peint(TETE.w, TETE.h, (i, j) => {
      const x = i - TETE.x;
      const y = j - TETE.y;
      const ax = Math.abs(x);
      const grain = (relief(i / 9, j / 6) - 0.5) * 0.3 + (trame(i, j) - 0.5) * 0.13;
      // le visage : large au front, resserré au menton
      const demi = y < 4 ? 35 : 35 - ((y - 4) / 36) ** 2 * 15;
      if (y > -56 && y < 40 && ax < demi) {
        const nx = x / demi;
        let l = 0.68 - nx * 0.3 - nx * nx * 0.12;
        if (y < -48) l -= 0.24; // le bandeau
        if (Math.hypot(ax - 17, (y + 28) * 1.3) < 13) l -= 0.13; // les orbites
        if (Math.hypot((ax - 21) * 0.9, y - 4) < 10) l += 0.1; // les pommettes
        if (y > 30) l -= 0.12;
        return PIERRE[ton(l + grain)]!;
      }
      const large =
        y < -52 ? Math.sqrt(Math.max(0, 1 - ((y + 52) / 40) ** 2)) * 50 : 50 + ((y + 52) / 112) * 40;
      if (ax > large || y < -92) return 0;
      const nx = x / large;
      const l = 0.6 - nx * 0.36 - (ax < demi + 6 && y > -56 ? 0.2 : 0) + grain;
      const raye = (((y + ax * 0.34 + 200) / 6) | 0) % 2 === 0;
      return (raye ? RAYURE : PIERRE)[ton(l)]!;
    }),
  );
}

/** Le nez, encore en place ou en plein vol. */
export const nezSphinx = (): HTMLCanvasElement =>
  garde('sphinx-nez', () =>
    peint(19, 29, (i, j) => {
      const demi = 3.5 + (j / 29) ** 2 * 5.6;
      const x = i - 9;
      if (Math.abs(x) > demi) return 0;
      if (j > 24 && Math.abs(Math.abs(x) - 4) < 1.6) return PIERRE[0]!;
      return PIERRE[ton(0.72 - (x / demi) * 0.34 + (trame(i, j) - 0.5) * 0.15 - (j > 25 ? 0.2 : 0))]!;
    }),
  );
