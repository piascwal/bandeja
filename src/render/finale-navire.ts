import { encre, garde, h, melangeHex, peint, relief, trame } from './finale-outils';
import { canvas, px } from './primitives';

/**
 * Le Titanic, vu de profil et de nuit, aux vraies proportions (à peine rehaussées). Le repère : sa poupe à gauche,
 * sa ligne de flottaison en y = 0. Il est dessiné une fois, puis découpé en deux moitiés quand il casse.
 */
export interface Navire {
  img: HTMLCanvasElement;
  /** longueur, hauteur au-dessus de l'eau et profondeur dessous (px) */
  L: number;
  haut: number;
  tirant: number;
}

export function navire(l: number): Navire {
  const L = Math.round(l);
  const haut = Math.ceil(L * 0.4);
  const tirant = Math.ceil(L * 0.05);
  return { img: garde(`paquebot:${L}`, () => peintNavire(L, haut, tirant)), L, haut, tirant };
}

const LUEUR = ['#ffd98a', '#ffc25e', '#fff0bc', '#e89a3c'];
/** La hauteur du pont supérieur de la coque, en fraction de L : relevé aux deux bouts. */
const tonture = (u: number): number =>
  0.086 + 0.02 * (2 * u - 1) ** 2 + (u > 0.88 ? 0.016 : 0) + (u < 0.1 ? 0.01 : 0);

function peintNavire(L: number, haut: number, tirant: number): HTMLCanvasElement {
  const [cv, g] = canvas(L + 4, haut + tirant);
  const f = (k: number) => Math.round(k * L);
  g.drawImage(peintCoque(L, haut, tirant), 0, 0);
  g.translate(0, haut);
  const p = (x: number, y: number, w: number, ht: number, c: string) => px(g, x, -y, w, ht, c);
  // les trois ponts, de plus en plus courts, avec leurs promenades éclairées
  const etage = Math.max(4, f(0.021));
  const pied = f(0.088);
  for (const [n, x0, x1] of [
    [0, 0.17, 0.83],
    [1, 0.2, 0.8],
    [2, 0.235, 0.785],
  ] as const) {
    const y = pied + (n + 1) * etage;
    p(f(x0), y, f(x1 - x0), etage, '#8f98b4');
    p(f(x0), y, f(x1 - x0), 1, '#dfe6f6');
    p(f(x0), y - etage + 1, f(x1 - x0), 1, '#4a5273');
    for (let x = f(x0) + 2; x < f(x1) - 2; x += 3) {
      const allume = h(x * 3.7 + n * 91) < 0.8;
      p(x, y - 1, 2, etage - 2, allume ? LUEUR[Math.floor(h(x + n * 7) * 4)]! : '#232a48');
    }
  }
  const pont = pied + 3 * etage;
  // la passerelle, à l'avant, et les cabines basses
  p(f(0.765), pont + f(0.018), f(0.035), f(0.018), '#a4adc8');
  for (let x = f(0.768); x < f(0.797); x += 2) p(x, pont + f(0.014), 1, 2, '#ffd98a');
  p(f(0.1), f(0.1) + f(0.016), f(0.05), f(0.016), '#7d86a4');
  // les canots, sous leurs bossoirs
  for (let i = 0; i < 16; i++) {
    const x = f(0.25 + (i < 8 ? i * 0.027 : 0.3 + (i - 8) * 0.027));
    const w = Math.max(3, f(0.021));
    p(x, pont + 4, w, 1, '#f4f7ff');
    p(x, pont + 3, w, 2, '#aab3cc');
    p(x, pont + 6, 1, 6, '#5a6384');
  }
  for (const c of [0.315, 0.435, 0.555, 0.675]) cheminee(g, f(c), pont, f(0.043), f(0.125));
  mats(g, L, f, pont);
  return cv;
}

/** La coque : tôles rivetées, hublots allumés, liseré d'or, œuvres vives rouges. */
function peintCoque(L: number, haut: number, tirant: number): HTMLCanvasElement {
  const NOIR = ['#070811', '#0e111f', '#191e33', '#2b334f', '#4a5578'].map(encre);
  const ROUGE = ['#3a0f14', '#5c1a1a', '#7e2822'].map(encre);
  const or = encre('#c9a24a');
  const blanc = encre('#c9d2e8');
  return peint(L + 4, haut + tirant, (x, j) => {
    const y = haut - j; // au-dessus de l'eau
    const u = x / L;
    const pont = tonture(u) * L;
    // l'étrave presque droite, la voûte de la poupe
    const avant = L * (0.985 + 0.012 * Math.max(0, y / pont));
    const arriere =
      y > 0 ? L * 0.05 * Math.max(0, 1 - y / (pont * 0.62)) ** 0.7 : L * (0.05 + (-y / tirant) * 0.03);
    if (y > pont || x > avant || x < arriere) return 0;
    if (y <= 0) return ROUGE[Math.floor(relief(x / 8, y / 3) * 2.4 + trame(x, j) * 0.7)]!;
    const v = y / pont;
    if (y > pont - 1) return blanc;
    if (Math.abs(v - 0.86) < 0.5 / pont) return or;
    const rang = Math.round(pont * 0.17);
    if (
      rang > 1 &&
      Math.round(y) % rang === 1 &&
      x % 4 === 1 &&
      v < 0.82 &&
      v > 0.2 &&
      u > 0.05 &&
      u < 0.95 &&
      h(x * 1.3 + Math.round(y) * 17) < 0.72
    )
      return encre(LUEUR[Math.floor(h(x + y) * 4)]!);
    const tole = x % 17 === 0 || Math.round(y) % 9 === 0 ? -0.1 : 0;
    const l = 0.12 + v * 0.42 + tole + (relief(x / 11, y / 4) - 0.5) * 0.35 + (u > 0.93 ? 0.16 : 0);
    return NOIR[Math.max(0, Math.min(4, Math.floor(l * 4.6 + trame(x, j) * 0.6)))]!;
  });
}

/** Une cheminée inclinée vers l'arrière : un cylindre ocre, noir au sommet, cerclé et haubané. */
function cheminee(g: CanvasRenderingContext2D, x: number, pont: number, w: number, ht: number): void {
  for (let y = 0; y < ht; y++) {
    const dec = Math.round(-y * 0.13);
    const suie = y > ht * 0.76;
    for (let i = 0; i < w; i++) {
      const k = (i + 0.5) / w;
      const l = Math.sin((0.12 + k * 0.88) * Math.PI) * 0.9 + (0.45 - k) * 0.5;
      const n = Math.max(0, Math.min(3, Math.floor(l * 3.4 + (trame(i + x, y) - 0.5) * 0.7)));
      const c = suie
        ? ['#05060c', '#0c0e18', '#1a1e2e', '#343c56'][n]!
        : ['#5c3418', '#8e5a26', '#c2873c', '#ecc074'][n]!;
      px(
        g,
        x - w / 2 + i + dec,
        -pont - y,
        1,
        1,
        y === Math.round(ht * 0.72) || y === 2 ? melangeHex(c, '#1a1836', 0.4) : c,
      );
    }
  }
}

/** Les deux mâts, la hune de vigie, les étais et leur guirlande de feux. */
function mats(g: CanvasRenderingContext2D, L: number, f: (k: number) => number, pont: number): void {
  const mat = (x: number, y0: number, y1: number) => {
    for (let y = y0; y < y1; y++)
      px(g, x - (y - y0) * 0.1, -y, y < y1 * 0.6 ? 2 : 1, 1, y % 5 ? '#8c7a6a' : '#b7a48e');
  };
  const cable = (x0: number, y0: number, x1: number, y1: number, mou: number) => {
    for (let i = 0; i <= L * 0.3; i++) {
      const k = i / (L * 0.3);
      const y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * mou;
      px(g, x0 + (x1 - x0) * k, -y, 1, 1, i % 6 === 0 ? '#ffe2a0' : '#5a6384');
    }
  };
  const haut = f(0.37);
  cable(f(0.12), haut - 2, f(0.86), haut, f(0.05));
  cable(f(0.86), haut, f(0.995), f(0.12), 2);
  cable(f(0.12), haut - 2, f(0.005), f(0.11), 2);
  cable(f(0.86), haut, f(0.79), pont, 0);
  mat(f(0.15), f(0.1), haut);
  mat(f(0.89), f(0.1), haut);
  px(g, f(0.865), -f(0.25), 6, 4, '#6a5a4e');
  px(g, f(0.865), -f(0.25), 6, 1, '#b7a48e');
  px(g, f(0.86), -haut - 1, 2, 2, '#fff6d0');
  px(g, 1, -f(0.15), 1, f(0.045), '#8c7a6a');
}

/** Le contour déchiré de la coque par où elle se casse : x (relatif à la cassure) selon la hauteur y. */
export function dechirure(y: number, L: number): number {
  return Math.round((h(Math.floor(y / 3) + 60) - 0.5) * 0.035 * L + (h(Math.floor(y / 9)) - 0.5) * 0.03 * L);
}

/** Une moitié du navire, coupée à la cassure `xb` ; la plaie montre les ponts éventrés, en feu. */
export function moitieNavire(
  n: Navire,
  xb: number,
  cote: 'poupe' | 'proue',
  eteint: boolean,
): HTMLCanvasElement {
  return garde(`moitie:${n.L}:${xb}:${cote}:${eteint}`, () => {
    const [cv, g] = canvas(n.L + 4, n.haut + n.tirant);
    const poupe = cote === 'poupe';
    for (let j = 0; j < cv.height; j++) {
      const x = xb + dechirure(n.haut - j, n.L);
      const w = poupe ? x : cv.width - x;
      g.drawImage(n.img, poupe ? 0 : x, j, w, 1, poupe ? 0 : x, j, w, 1);
      const y = n.haut - j;
      if (y > n.L * 0.15 || y < -2) continue;
      for (let i = 0; i < 6; i++) {
        const feu = h(i * 3 + j * 1.7);
        const c = y % 5 === 0 ? '#5a6384' : feu < 0.3 ? '#ffb43a' : feu < 0.55 ? '#d8501a' : '#120c14';
        px(g, poupe ? x - 1 - i : x + i, j, 1, 1, c);
      }
    }
    if (eteint) eteins(g, cv.width, cv.height);
    return cv;
  });
}

/** Les lumières s'éteignent : tout ce qui était jaune et vif devient une vitre sombre. */
function eteins(g: CanvasRenderingContext2D, w: number, ht: number): void {
  const img = g.getImageData(0, 0, w, ht);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4)
    if (d[i]! > 200 && d[i]! - d[i + 2]! > 60) [d[i], d[i + 1], d[i + 2]] = [34, 42, 70];
    else for (let n = 0; n < 3; n++) d[i + n] = d[i + n]! * 0.8;
  g.putImageData(img, 0, 0);
}
