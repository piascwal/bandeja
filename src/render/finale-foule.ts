import { encre, garde, h, melangeHex } from './finale-outils';
import { texte } from './police';
import { canvas, px } from './primitives';

/**
 * Les petits personnages des scènes de Pise et du Sphinx : touristes et habitants
 * qui se promènent, prennent des photos, sursautent, montrent du doigt, retiennent la
 * tour... Dessinés en quelques pixels, les pieds en (x, y).
 */
export type Attitude = 'debout' | 'photo' | 'marche' | 'bras' | 'pointe' | 'retient' | 'court';

const PEAUX = ['#f2c9a2', '#dba375', '#b0733f', '#7c4b2c'];
const HABITS = ['#d9483f', '#e8b83a', '#4c8fd0', '#e9e4d6', '#7d5bb8', '#4fa564', '#e07f38', '#33477e'];
const BAS = ['#2f3650', '#5a4a3e', '#7a7f94', '#3e5a7a', '#c2ab80'];
const CHEVEUX = ['#2a1c18', '#5a3620', '#a8743a', '#d8b46a', '#8a8a92'];
const CONTOUR = '#171524';

/** Le nombre de dessins d'une attitude, et leur cadence (par seconde de scène). */
const CADENCES: Record<Attitude, readonly [number, number]> = {
  debout: [2, 2],
  photo: [2, 1.5],
  marche: [4, 9],
  bras: [4, 12],
  pointe: [2, 4],
  retient: [2, 3],
  court: [4, 17],
};

const garderobe = <T>(liste: readonly T[], n: number, sel: number): T =>
  liste[Math.floor(h(n + sel) * liste.length)]!;

export function personnage(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  n: number,
  attitude: Attitude,
  t: number,
  sens: 1 | -1 = 1,
  e = 1,
): void {
  const [images, cadence] = CADENCES[attitude];
  const i = Math.floor(t * cadence + n) % images;
  const cv = garde(`perso:${n}:${attitude}:${i}:${sens}:${e}`, () => silhouette(n, attitude, i, sens, e));
  const saut = attitude === 'bras' ? [0, 2, 3, 1][i]! * e : 0;
  g.drawImage(cv, Math.round(x + 2 * e - cv.width / 2), Math.round(y - cv.height + 2 - saut));
}

/** Un personnage : jambes et bras articulés, vêtements ombrés, cheveux ou chapeau, puis un contour d'un pixel. */
function silhouette(n: number, attitude: Attitude, i: number, sens: 1 | -1, e: number): HTMLCanvasElement {
  const u = 1.15 * e; // une unité : le personnage en fait quinze
  const l = Math.ceil(22 * u);
  const ht = Math.ceil(24 * u);
  const [cv, g] = canvas(l, ht);
  g.translate(Math.floor(l / 2), ht - 2);
  const peau = garderobe(PEAUX, n, 900);
  const habit = garderobe(HABITS, n, 910);
  const bas = garderobe(BAS, n, 915);
  const cheveux = garderobe(CHEVEUX, n, 925);
  const robe = h(n + 935) < 0.3;
  const longs = robe || h(n + 936) < 0.2;
  const ombre = (c: string) => melangeHex(c, '#1a1836', 0.35);
  /** un membre : un trait épais, d'un point à l'autre (y vers le haut) */
  const membre = (x0: number, y0: number, x1: number, y1: number, ep: number, c: string) => {
    const pas = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * u));
    const w = Math.max(1, Math.round(ep * u));
    for (let k = 0; k <= pas; k++) {
      const a = k / pas;
      px(g, sens * (x0 + (x1 - x0) * a) * u - w / 2, -(y0 + (y1 - y0) * a) * u - w / 2, w, w, c);
    }
  };
  const bloc = (x0: number, y1: number, w: number, hh: number, c: string) =>
    px(
      g,
      (sens > 0 ? x0 : -x0 - w) * u,
      -y1 * u,
      Math.max(1, Math.round(w * u)),
      Math.max(1, Math.round(hh * u)),
      c,
    );
  const court = attitude === 'court';
  const bouge = court || attitude === 'marche';
  const pas = bouge ? [1, 0.2, -1, -0.2][i]! * (court ? 3.2 : 2) : 0;
  const leve = bouge ? [0, 1, 0, 1][i]! * (court ? 1.6 : 0.6) : 0;
  const penche = court ? 1.4 : attitude === 'retient' ? 1.2 : 0;
  // les jambes : cuisse, genou, pied ; celle du fond est plus sombre
  for (const cote of [-1, 1]) {
    const pied = bouge ? cote * pas : cote * 1.2;
    const genou = bouge ? pied * 0.45 + (court ? 0.9 : 0.4) : pied * 0.9;
    const c = cote < 0 ? ombre(bas) : bas;
    membre(cote * 0.7, 6, genou, 3.4, 1.7, robe ? ombre(peau) : c);
    membre(genou, 3.4, pied, cote * pas < 0 ? leve * 0.9 + 0.5 : 0.7, 1.5, robe ? peau : c);
    bloc(pied - 0.8, (cote * pas < 0 ? leve * 0.9 : 0) + 0.9, 2.2, 0.9, '#241f2c');
  }
  const epaule: [number, number] = [penche * 0.8, 10.6];
  const bras = (mainX: number, mainY: number, c: string, devant: boolean) => {
    const cx = (epaule[0] + mainX) / 2 - (devant ? 0.2 : -0.2);
    const cy = (epaule[1] + mainY) / 2 - 0.8;
    membre(epaule[0], epaule[1], cx, cy, 1.4, c);
    membre(cx, cy, mainX, mainY, 1.1, devant ? peau : ombre(peau));
  };
  const agite = i % 2;
  const mains: Record<Attitude, [number, number, number, number]> = {
    debout: [-2.4, 6.2, 2.6, 6.4],
    photo: [2.6, 12.4, 3, 12],
    marche: [-pas * 1.1, 6.8, pas * 1.1, 6.8],
    court: [-pas * 1.1, 8.6, pas * 1.2 + 1, 9],
    bras: [-3.4 - agite, 16.5, 3.6 + agite, 16.8],
    pointe: [-1.8, 6.6, 5.6, 13.6 + agite * 0.4],
    retient: [5.4, 13.6, 5.8, 12.2],
  };
  const [mx0, my0, mx1, my1] = mains[attitude];
  bras(mx0, my0, ombre(habit), false);
  // le buste, la hanche, et l'ombre du côté opposé à la lumière
  for (let y = 5.6; y < 11.4; y += 0.5 / u) {
    const k = (y - 5.6) / 5.8;
    const demi = 1.75 + 0.5 * k;
    const xb = penche * 0.8 * k;
    bloc(xb - demi, y + 0.5, demi * 2, 0.8, habit);
    bloc(xb - demi, y + 0.5, demi * 0.7, 0.8, ombre(habit));
  }
  if (robe)
    for (let y = 3; y < 6.4; y += 0.5 / u) {
      const demi = 1.9 + (6.4 - y) * 0.45;
      bloc(-demi, y + 0.5, demi * 2, 0.8, habit);
      bloc(-demi, y + 0.5, demi * 0.7, 0.8, ombre(habit));
    }
  else bloc(-1.9, 6.2, 3.8, 0.7, '#2a2230');
  // la tête : cheveux, visage, œil ; chapeau de paille ou casquette pour certains
  const tx = penche * 1.2;
  bloc(tx - 0.7, 12.4, 1.5, 1.2, ombre(peau));
  if (longs) bloc(tx - 2.2, 15.8, 1.8, 5, cheveux);
  bloc(tx - 1.8, 16, 3.8, 4, peau);
  bloc(tx - 2, 16.4, 4, 1.3, cheveux);
  bloc(tx - 2.1, 16, 1.4, 2.6, cheveux);
  bloc(tx + 0.9, 14.4, 0.7, 0.8, CONTOUR);
  const coiffe = h(n + 920);
  if (coiffe < 0.25) {
    bloc(tx - 3, 16.3, 6.2, 0.8, '#d8bd80');
    bloc(tx - 1.8, 17.6, 3.8, 1.5, '#efdca8');
  } else if (coiffe < 0.45) {
    bloc(tx - 2, 17, 4, 1.4, habit);
    bloc(tx + 1.6, 16, 1.8, 0.7, ombre(habit));
  }
  bras(mx1, my1, habit, true);
  if (attitude === 'photo') {
    bloc(2.6, 14.6, 2.2, 1.7, '#2a2a36');
    if (i === 0) bloc(4.6, 14.8, 0.9, 0.9, '#ffffff');
  }
  cerne(g, l, ht);
  return cv;
}

/** Un contour sombre d'un pixel autour de ce qui est dessiné : le personnage se détache de n'importe quel fond. */
function cerne(g: CanvasRenderingContext2D, w: number, ht: number): void {
  const img = g.getImageData(0, 0, w, ht);
  const p = new Uint32Array(img.data.buffer);
  const plein = p.map((v) => (v >>> 24 > 127 ? 1 : 0));
  const c = encre(CONTOUR);
  for (let y = 0; y < ht; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (plein[i]) continue;
      p[i] =
        (x > 0 && plein[i - 1]) ||
        (x < w - 1 && plein[i + 1]) ||
        (y > 0 && plein[i - w]) ||
        (y < ht - 1 && plein[i + w])
          ? c
          : 0;
    }
  g.putImageData(img, 0, 0);
}

/** Un « ! » qui clignote au-dessus d'une tête. */
export function surpris(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  n: number,
  e = 1,
): void {
  if (Math.floor(t * 5 + n) % 3 !== 0) texte(g, '!', x + 2 * e, y - 23 * e - 8, '#ffffff', 1, 'c');
}

/** Des pigeons (ou des ibis) : posés, puis qui s'envolent tous ensemble au moment du choc. */
export function oiseaux(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  nombre: number,
  envol: number,
  t: number,
): void {
  for (let i = 0; i < nombre; i++) {
    const ox = x + (h(i + 940) - 0.5) * 50;
    if (envol < 0) {
      px(g, ox, y - 2, 3, 2, '#8a8aa0');
      px(g, ox + (Math.floor(t * 2 + i) % 2 ? 2 : 0), y - 3, 1, 1, '#5a5a70');
      continue;
    }
    const d = envol * (60 + h(i + 950) * 80);
    const bx = ox + (h(i + 960) - 0.5) * d * 1.6;
    const by = y - 2 - d;
    const aile = Math.floor(t * 16 + i) % 2;
    px(g, bx - 2, by - aile, 2, 1, '#5a5a70');
    px(g, bx, by, 2, 1, '#8a8aa0');
    px(g, bx + 2, by - aile, 2, 1, '#5a5a70');
  }
}

/** Un chameau et son chamelier, qui avancent lentement. */
export function chameau(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  sens: 1 | -1,
  e = 1,
): void {
  const i = Math.floor(t * 6) % 4;
  const cv = garde(`chameau:${i}:${e}`, () => peintChameau(i, e));
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(sens, 1);
  g.drawImage(cv, -cv.width / 2, -cv.height + 2);
  g.restore();
}

function peintChameau(i: number, e: number): HTMLCanvasElement {
  const w = Math.ceil(46 * e);
  const ht = Math.ceil(44 * e);
  const [cv, g] = canvas(w, ht);
  g.translate(w / 2, ht - 2);
  const rond = (x: number, y: number, rx: number, ry: number, c: string) => {
    for (let dy = -ry * e; dy <= ry * e; dy++) {
      const l = rx * e * Math.sqrt(Math.max(0, 1 - (dy / (ry * e + 0.5)) ** 2));
      px(g, x * e - l, -y * e + dy, l * 2, 1, c);
    }
  };
  const trait = (x0: number, y0: number, x1: number, y1: number, ep: number, c: string) => {
    for (let k = 0; k <= 24; k++)
      rond(x0 + ((x1 - x0) * k) / 24, y0 + ((y1 - y0) * k) / 24, ep / 2, ep / 2, c);
  };
  // quatre pattes qui vont l'amble
  for (const [px0, phase, c] of [
    [-7, 1, '#8a5c2c'],
    [7, 1, '#8a5c2c'],
    [-9, 0, '#b57f40'],
    [5, 0, '#b57f40'],
  ] as const) {
    const pas = [2.2, 0, -2.2, 0][(i + phase * 2) % 4]!;
    trait(px0, 14, px0 + pas * 0.4, 7, 2.6, c);
    trait(px0 + pas * 0.4, 7, px0 + pas, 1, 1.8, c);
  }
  rond(-1, 17, 12, 5.4, '#a87238');
  rond(-1, 18, 11.4, 4.4, '#c68f4c');
  rond(-3, 23, 5.4, 4.4, '#c68f4c');
  trait(9, 18, 14, 17, 3.6, '#c68f4c');
  trait(14, 17, 16, 27, 2.8, '#c68f4c');
  rond(18, 28, 3.6, 2, '#d6a25e');
  px(g, 18 * e, -29 * e, e, e, '#171524');
  trait(-13, 19, -14, 13, 1, '#8a5c2c');
  // la selle, le chamelier et son chèche
  rond(-3, 23.5, 5.6, 2.6, '#a83a34');
  px(g, -8 * e, -22 * e, 10 * e, e, '#e8b83a');
  rond(-3, 29, 3, 4.6, '#e9e4d6');
  rond(-3.8, 29, 1.6, 4, '#bdb6a8');
  rond(-2.4, 35.4, 2, 2, '#b0733f');
  rond(-3, 37, 2.6, 1.4, '#4c8fd0');
  cerne(g, w, ht);
  return cv;
}
