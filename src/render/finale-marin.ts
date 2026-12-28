import { encre, garde, peint, trame } from './finale-outils';
import { px } from './primitives';

/** Les deux veilleurs de la hune, en gros plan : caban, casquette, écharpe. Le premier a les jumelles. */
const PEAU = ['#8a5236', '#c08058', '#e6b088', '#fbd8b4'].map(encre);
const CABAN = ['#0c1226', '#17213f', '#26345c', '#3c4e80'].map(encre);
const LAINE = [
  ['#5a1a1e', '#8c2a2a', '#c04a3c'],
  ['#2a4a3c', '#3e6e54', '#64a078'],
].map((l) => l.map(encre));
const NOIR = encre('#0c0a14');
const TETE_R = 15;

/** Un ton pris dans une rampe, tramé. */
const ton = (rampe: readonly number[], l: number, i: number, j: number): number =>
  rampe[Math.max(0, Math.min(rampe.length - 1, Math.floor(l * rampe.length + (trame(i, j) - 0.5) * 0.8)))]!;

/** Le buste et la tête, de trois quarts, tournés vers la droite ; la lune les éclaire de dos, à gauche. */
function buste(modele: number, effroi: boolean): HTMLCanvasElement {
  return garde(`marin:${modele}:${effroi}`, () =>
    peint(64, 96, (i, j) => {
      const x = i - 30;
      const y = j - 26;
      const rond = (cx: number, cy: number, rx: number, ry: number) =>
        ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      const visage = rond(1, 2, TETE_R - 2, TETE_R);
      const nez = x > 11 && x < 18 && y > -1 && y < 6 && x - 11 < (y + 2) * 1.1;
      // la casquette, sa visière et son galon
      if (y < -5 && y > -19 && rond(-1, -7, 16, 11) < 1)
        return y > -9 ? (y > -7 ? encre('#c9a24a') : NOIR) : ton(CABAN, 0.75 - x / 44 + (y + 10) / 40, i, j);
      if (y >= -6 && y < -3 && x > 4 && x < 21) return NOIR;
      if (visage < 1 || nez) {
        if (Math.abs(x - 8) < (effroi ? 3 : 2) && Math.abs(y - 1) < (effroi ? 3.4 : 1.5))
          return x > 8 && Math.abs(y - 1) < 1.6 ? NOIR : encre('#fff8ea');
        if (y < -1 && y > -4 && x > 3 && x < 12) return encre('#4a2c1c');
        if (effroi ? rond(9, 11, 3.4, 3.6) < 1 : y > 9 && y < 11 && x > 5 && x < 13) return encre('#4a1a1a');
        if (rond(-4, 3, 2.6, 4) < 1) return ton(PEAU, 0.35, i, j);
        if (modele === 1 && y > 7 && visage < 1)
          return ton(['#3a2218', '#5e3a24', '#8a5c38'].map(encre), 0.6 - x / 40, i, j);
        if (x < -7) return encre(modele ? '#5e3a24' : '#2a1c18');
        return ton(PEAU, 0.78 - Math.abs(x + 3) / 30 - Math.max(0, y - 6) / 34, i, j);
      }
      if (y > 13 && y < 24 && Math.abs(x + 1) < 14 + (y - 13) * 0.4)
        return ton(LAINE[modele]!, 0.7 - x / 50 + ((i + j * 2) % 5 < 2 ? -0.25 : 0.1), i, j);
      const epaule = 13 + Math.sqrt(Math.max(0, y - 18)) * 3.4;
      if (y > 18 && Math.abs(x) < Math.min(26, epaule)) {
        const bouton = (rond(5, 34, 2, 2) < 1 || rond(5, 46, 2, 2) < 1 || rond(5, 58, 2, 2) < 1) && y > 28;
        if (bouton) return encre('#e8c060');
        if (Math.abs(x - 0) < 1) return NOIR;
        const revers = y < 36 && x > -11 + (y - 20) * 0.6 && x < 12 - (y - 20) * 0.6;
        return ton(CABAN, 0.62 - x / 62 + (revers ? 0.14 : 0) - Math.max(0, y - 50) / 120, i, j);
      }
      return 0;
    }),
  );
}

/** Une manche épaisse, de l'épaule à la main, puis la main. */
function manche(g: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[]): void {
  for (let n = 0; n < pts.length - 1; n++) {
    const [x0, y0] = pts[n]!;
    const [x1, y1] = pts[n + 1]!;
    for (let k = 0; k <= 20; k++) {
      const x = x0 + ((x1 - x0) * k) / 20;
      const y = y0 + ((y1 - y0) * k) / 20;
      px(g, x - 6, y - 5, 12, 11, '#0c1226');
      px(g, x - 5, y - 5, 10, 8, '#26345c');
      px(g, x - 5, y - 5, 4, 5, '#3c4e80');
    }
  }
  const [mx, my] = pts[pts.length - 1]!;
  px(g, mx - 5, my - 6, 11, 11, '#0c0a14');
  px(g, mx - 4, my - 5, 9, 9, '#e6b088');
  px(g, mx - 4, my - 5, 5, 4, '#fbd8b4');
}

/** Un veilleur, coupé à la taille par le bord de la hune. (x, y) : le bas de son buste. `vu` : l'iceberg est là. */
export function marin(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  modele: 0 | 1,
  vu: boolean,
  t: number,
): void {
  const souffle = Math.round(Math.sin(t * 3 + modele) * 0.8);
  const recul = vu ? -3 : 0;
  g.save();
  g.translate(Math.round(x + recul), Math.round(y + souffle));
  g.drawImage(buste(modele, vu), -30, -94);
  if (modele === 0) {
    if (vu)
      manche(g, [[14, -44], [32, -52], [54, -66 + Math.round(Math.sin(t * 24))]]); // prettier-ignore
    else {
      manche(g, [[14, -40], [26, -48], [22, -64]]); // prettier-ignore
      // les jumelles, devant les yeux
      px(g, 8, -75, 20, 12, '#0c0a14');
      px(g, 9, -74, 18, 4, '#5a4a34');
      px(g, 9, -70, 18, 5, '#2e2620');
      px(g, 24, -76, 5, 14, '#c9a24a');
      px(g, 28, -74, 2, 10, '#9cc4ea');
    }
  } else {
    const tire = vu ? Math.round(Math.sin(t * 26) * 5) : 0;
    manche(g, vu ? [[14, -44], [26, -62], [29, -84 + tire]] : [[14, -40], [20, -26], [30, -18]]); // prettier-ignore
  }
  g.restore();
}
