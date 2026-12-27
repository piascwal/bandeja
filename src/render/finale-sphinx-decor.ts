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

/** Le Sphinx de profil, couché : corps de lion, pattes, némès rayé, nez intact. Regarde à droite. */
export const SPHINX_PROFIL = { w: 236, h: 148, visage: [222, 42] as const };
export function profilSphinx(): HTMLCanvasElement {
  const { w, h: ht } = SPHINX_PROFIL;
  return patine(
    'sphinx',
    w,
    ht,
    (c) => {
      const f = (x: number, y: number, l: number, hh: number, col: string) => px(c, x, ht - y, l, hh, col);
      // la croupe ronde, le dos, les pattes
      for (let i = 0; i < 58; i++)
        f(
          4 + Math.round(30 * (1 - Math.sqrt(Math.max(0, 1 - (i / 58) ** 2)))),
          i + 1,
          70,
          1,
          i % 9 < 2 ? '#c08a40' : '#d8a854',
        );
      for (let x = 30; x < 180; x++)
        f(x, 46 + Math.sin(x / 26) * 4, 1, 50, x % 23 < 2 ? '#b8823c' : '#deb060');
      f(172, 78, 40, 78, '#d8a854');
      for (let i = 0; i < 6; i++) f(172, 70 - i * 11, 40, 2, '#b8823c');
      f(190, 15, 46, 15, '#e8c070');
      f(226, 15, 10, 15, '#deb060');
      for (const x of [228, 232]) f(x, 9, 1, 9, '#96602c');
      // le némès, ses rayures bleues passées
      for (let i = 0; i < 74; i++) {
        const bombe = i > 60 ? (i - 60) ** 2 / 9 : 0;
        f(156 + bombe * 0.8, 72 + i, 44 - bombe * 1.4, 1, i % 8 < 4 ? '#4a86a0' : '#deb060');
      }
      // le visage
      f(196, 136, 26, 62, '#f2d088');
      f(194, 138, 28, 7, '#c08a40');
      f(218, 74, 6, 2, '#c08a40');
      f(222, 116, 7, 16, '#f2d088');
      f(220, 103, 10, 5, '#deb060');
      f(209, 119, 9, 4, '#fff6e0');
      f(214, 119, 4, 4, '#2a1a10');
      f(207, 124, 13, 2, '#96602c');
      f(212, 92, 10, 2, '#96602c');
      f(204, 78, 14, 5, '#deb060');
    },
    1.5,
  );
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
