import { degrade, nuage } from './finale-ciel';
import { bruit, encre, garde, h, patine, peint, relief, trame } from './finale-outils';
import { disque, px } from './primitives';

const MARBRE = ['#6a5c58', '#a08e7c', '#cdbfa4', '#ece2cc', '#fffaf0'].map(encre);
const CREUX = ['#4a3c44', '#6a5650'].map(encre);

/** La tour, vue de face : un vrai cylindre, dont les arcades se resserrent vers les bords. */
export function tour(l: number, ht: number): HTMLCanvasElement {
  const etage = ht / 8.3;
  return garde(`tour:${l}:${ht}`, () =>
    peint(l + 7, ht + 3, (i, j) => {
      const y = ht + 3 - j; // hauteur au-dessus du sol
      const n = Math.floor(y / etage);
      const clocher = n >= 7;
      const demi = (clocher ? l * 0.36 : l / 2) + (y % etage < 2 ? 2 : 0);
      const x = i - (l + 7) / 2 + 0.5;
      if (Math.abs(x) > demi) return 0;
      const nx = x / demi;
      const dans = (y % etage) / etage;
      const lum =
        0.74 - nx * 0.42 - nx * nx * 0.12 + (trame(i, j) - 0.5) * 0.16 + (bruit(i / 4, j / 3) - 0.5) * 0.12;
      const nb = clocher ? 5 : n === 0 ? 7 : 13;
      const p = (((Math.asin(nx) / Math.PI + 0.5) * nb) % 1) - 0.5;
      const arc = 0.78 - p * p * 1.4;
      const bas = n === 0 ? 0.1 : 0.2;
      if (dans < 0.09) return MARBRE[Math.min(4, Math.max(0, Math.floor(lum * 5 + 0.7)))]!;
      if (dans < 0.16) return MARBRE[Math.max(0, Math.floor(lum * 5 - 1.3))]!;
      if (Math.abs(p) < 0.3 && dans > bas && dans < arc && (n > 0 || Math.abs(p) < 0.2))
        return n === 0 ? MARBRE[Math.max(0, Math.floor(lum * 5 - 1))]! : CREUX[lum > 0.55 ? 1 : 0]!;
      return MARBRE[Math.min(4, Math.max(0, Math.floor(lum * 5)))]!;
    }),
  );
}

/** Le duomo et le baptistère, à gauche de la place. */
function duomo(w: number, ht: number): HTMLCanvasElement {
  return patine('duomo', w, ht, (c) => {
    const f = (x: number, y: number, l: number, hh: number, col: string) =>
      px(c, x * w, ht - y * ht, l * w, hh * ht, col);
    // le baptistère : un tambour et sa coupole
    for (let i = 0; i < ht * 0.42; i++) {
      const k = i / (ht * 0.42);
      const l = w * 0.125 * Math.sqrt(k);
      px(c, w * 0.135 - l, ht * 0.2 + i * 0.75, l * 2, 1, k < 0.12 ? '#e8c878' : '#c8785a');
    }
    f(0.01, 0.5, 0.25, 0.5, '#ece2cc');
    f(0, 0.5, 0.27, 0.03, '#fffaf0');
    f(0, 0.27, 0.27, 0.03, '#fffaf0');
    for (let i = 0; i < 8; i++) {
      f(0.03 + i * 0.029, 0.44, 0.012, 0.13, '#7a6a68');
      f(0.03 + i * 0.029, 0.2, 0.012, 0.2, '#a08e7c');
    }
    // la nef, son toit rouge, la coupole de la croisée
    disque(c, w * 0.72, ht * 0.35, Math.round(w * 0.085), '#7fa89a');
    f(0.715, 0.93, 0.012, 0.12, '#e8c878');
    f(0.42, 0.6, 0.56, 0.6, '#e4d8c0');
    f(0.42, 0.66, 0.56, 0.08, '#c8785a');
    f(0.42, 0.4, 0.56, 0.025, '#fffaf0');
    for (let i = 0; i < 15; i++) {
      f(0.46 + i * 0.034, 0.54, 0.012, 0.11, '#7a6a68');
      f(0.46 + i * 0.034, 0.3, 0.014, 0.22, '#a89a88');
    }
    // la façade, à pignon, et ses galeries
    for (let i = 0; i < ht * 0.2; i++) px(c, w * 0.4 - i * 0.62, ht * 0.18 + i, i * 1.24 + 2, 1, '#f4ecdc');
    f(0.3, 0.62, 0.2, 0.62, '#f4ecdc');
    for (let n = 0; n < 3; n++) {
      f(0.295, 0.62 - n * 0.13, 0.21, 0.022, '#ffffff');
      for (let i = 0; i < 7; i++) f(0.312 + i * 0.026, 0.58 - n * 0.13, 0.011, 0.08, '#7a6a68');
    }
    for (const x of [0.32, 0.385, 0.45]) f(x, 0.19, 0.032, 0.19, '#7a4a3a');
  });
}

/** Les collines de Toscane et leurs cyprès, puis la pelouse tondue en bandes. */
function campagne(W: number, H: number, sol: number): HTMLCanvasElement {
  const loin = ['#7fa8c8', '#92b8cc'].map(encre);
  const pres = ['#4a8a5a', '#62a064', '#86b86a'].map(encre);
  const herbe = ['#1f7038', '#2f8a40', '#46a44a', '#6cc05a'].map(encre);
  return garde(`toscane:${W}:${H}`, () =>
    peint(W + 24, H - sol + 60, (i, j) => {
      const y = j - 48 + sol;
      if (y >= sol) {
        const k = (y - sol) / (H - sol);
        const bande = Math.floor((i - W / 2) / (14 + k * 30) + 50) % 2 ? 0.16 : 0;
        const l = 0.32 + bande + (relief(i / 5, y / 2) - 0.5) * 0.45 + (y - sol < 2 ? 0.4 : 0);
        return herbe[Math.max(0, Math.min(3, Math.floor(l * 4 + trame(i, y) * 0.8)))]!;
      }
      const cypres = Math.floor(i / 9);
      const dx = (i % 9) - 4.5;
      const crete = sol - 9 - relief(i / 46, 4) * 22;
      if (h(cypres + 40) > 0.62) {
        const ht = 12 + h(cypres) * 9;
        const pied = sol - 5 - relief(cypres * 0.2, 4) * 20;
        const v = (pied - y) / ht;
        if (v > 0 && v < 1 && Math.abs(dx) < 2.6 * Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.12)))
          return pres[dx < -0.5 ? 1 : 0]!;
      }
      if (y > crete) return pres[Math.min(2, Math.floor(relief(i / 14, y / 5) * 2.2 + trame(i, y) * 0.9))]!;
      return y > sol - 16 - relief(i / 70, 12) * 40 ? loin[trame(i, y) > 0.5 ? 1 : 0]! : 0;
    }),
  );
}

/** Tout ce qui est derrière la tour. */
export function decorPise(g: CanvasRenderingContext2D, W: number, H: number, sol: number, t: number): void {
  g.drawImage(degrade(W + 24, sol + 12, ['#1f66dc', '#3f8cf4', '#74b8ff', '#b4dcff', '#eaf6ff']), -12, -12);
  // le soleil, dans le dos de la balle
  for (const [r, c, a] of [
    [34, '#fff2c0', 0.25],
    [22, '#fff2c0', 0.4],
    [13, '#fffbe8', 1],
  ] as const) {
    g.globalAlpha = a;
    disque(g, W * 0.9, H * 0.16, r, c);
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 6; i++)
    nuage(
      g,
      ((h(i * 3) * 1.2 + t * 0.012 * (1 + i * 0.3)) % 1.2) * W - 20,
      H * (0.12 + h(i + 4) * 0.34),
      50 + h(i + 8) * 70,
      i % 4,
    );
  g.drawImage(campagne(W, H, sol), -12, sol - 48);
  const w = Math.round(W * 0.44);
  const ht = Math.round(H * 0.34);
  g.drawImage(duomo(w, ht), Math.round(W * 0.03), sol - ht + 2);
  // l'allée de pierre
  for (let y = 0; y < 7; y++)
    px(g, W * 0.3 - y * 6, sol + 9 + y, W, 1, y === 0 ? '#fff6e0' : y % 3 ? '#e4d8c0' : '#cdbfa4');
}
