import { LARG, LONG } from '@core/constants';
import type { Decal } from './effets';
import { clamp01, encre, freine, garde, h, peint, trame } from './finale-outils';
import { px } from './primitives';
import type { Vue } from './vue';

/**
 * Le terrain cassé par un super coup. Il est peint pixel par pixel, à la taille des pixels du décor : la moquette
 * éclate en plaques soulevées autour d'un trou, on voit la dalle de béton dessous, et des fissures courent.
 */
const LARGE = 92;
const HAUT = 46;
const MODELES = 3;
/** Les fissures se propagent d'abord, les plaques se soulèvent ensuite (s). */
const PROPAGE_S = 0.22;
const IMAGES = 6;

const TROU = ['#0a0810', '#191420', '#2c2430'].map(encre);
const LAVE = ['#5a0f08', '#c8321a', '#ff8a1a', '#ffe07a'].map(encre);
const BETON = ['#4c4650', '#77707a', '#a29a9c', '#cfc8c0'].map(encre);
const MOQUETTE = ['#123472', '#1d4fa4', '#3a78d8', '#79aef4'].map(encre);
const FENTE = encre('#0c1430');
const ARETE = encre('#8fbcf4');

interface Fissure {
  points: { x: number; y: number }[];
}

/** Les fissures : des lignes brisées qui partent du trou, et bifurquent. */
function fissures(modele: number): Fissure[] {
  const lignes: Fissure[] = [];
  const pousse = (x: number, y: number, a: number, long: number, n: number, rang: number) => {
    const points = [{ x, y }];
    for (let i = 0; i < long; i++) {
      if (i % 4 === 0) a += (h(n * 31 + i) - 0.5) * 1.1;
      x += Math.cos(a);
      y += Math.sin(a) * 0.5;
      points.push({ x, y });
      if (rang < 2 && i > 4 && h(n * 17 + i * 3) < 0.09)
        pousse(x, y, a + (h(n + i) < 0.5 ? 0.8 : -0.8), long * 0.45, n * 7 + i, rang + 1);
    }
    lignes.push({ points });
  };
  for (let b = 0; b < 11; b++) {
    const a = ((b + h(b + modele * 40) * 0.7) / 11) * Math.PI * 2;
    pousse(Math.cos(a) * 9, Math.sin(a) * 4.5, a, 14 + h(b + modele * 50) * 24, b + modele * 100, 0);
  }
  return lignes;
}

/** Le dégât à un moment de sa naissance (`k`, 0 → 1), centré dans l'image. `lave` : le volcan a tout percé. */
function peintDegat(modele: number, k: number, lave: boolean): HTMLCanvasElement {
  const fente = new Uint8Array(LARGE * HAUT);
  for (const { points } of fissures(modele))
    points.slice(0, Math.ceil(points.length * k)).forEach(({ x, y }, i) => {
      const cx = Math.round(x + LARGE / 2);
      const cy = Math.round(y + HAUT / 2);
      for (const [dx, dy] of i < points.length * 0.45
        ? [
            [0, 0],
            [1, 0],
          ]
        : [[0, 0]]) {
        // prettier-ignore
        const p = (cy + dy!) * LARGE + cx + dx!;
        if (cx > 0 && cx < LARGE - 2 && cy > 0 && cy < HAUT - 1) fente[p] = 1;
      }
    });
  // le bord du trou est anguleux : un rayon par secteur, sans arrondi
  const rayon = (a: number) => {
    const u = ((a / (Math.PI * 2) + 1) % 1) * 13;
    const n = Math.floor(u);
    const r = (q: number) => 9 + h((q % 13) + modele * 60) * 7;
    return (r(n) + (r(n + 1) - r(n)) * (u - n)) * (0.45 + 0.55 * k);
  };
  return peint(LARGE, HAUT, (i, j) => {
    const x = i - LARGE / 2;
    const y = (j - HAUT / 2) * 2;
    const d = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    const r = rayon(a);
    const grain = trame(i, j);
    if (d < r * 0.72) {
      const fond = d / (r * 0.72);
      if (lave) return LAVE[Math.max(0, Math.min(3, Math.floor((1.05 - fond) * 4 + grain * 0.7)))]!;
      return TROU[Math.min(2, Math.floor(fond * 1.7 + grain * 0.8 + (y < -r * 0.3 ? 0.6 : 0)))]!;
    }
    // la tranche de la dalle : du béton cassé, éclairé en bas du trou, à l'ombre en haut
    if (d < r) return BETON[Math.max(0, Math.min(3, Math.floor(1.6 + (y / r) * 1.6 + grain * 0.9)))]!;
    // les plaques de moquette soulevées : une arête claire, une face, une ombre portée
    const secteur = Math.floor(((a / (Math.PI * 2) + 1) % 1) * 11 + modele * 0.3);
    const leve = r + 3 + h(secteur + modele * 70) * 9;
    if (k > 0.5 && d < leve && h(secteur + modele * 80) < 0.75) {
      const bord = (d - r) / (leve - r);
      if (bord < 0.16) return ARETE;
      return MOQUETTE[
        Math.max(0, Math.min(3, Math.floor(2.8 - bord * 1.6 + (y > 0 ? -0.8 : 0) + grain * 0.8)))
      ]!;
    }
    if (k > 0.5 && d < leve + 2.5 && y > 0) return FENTE;
    const p = j * LARGE + i;
    if (fente[p]) return lave && d < r * 1.9 && grain < 0.7 ? LAVE[2]! : FENTE;
    // la lèvre éclairée de chaque fissure lui donne de l'épaisseur
    if (i > 0 && j > 0 && fente[p - LARGE]) return ARETE;
    return 0;
  });
}

/** L'âge d'un dégât : il naît en quelques images, puis ne bouge plus. */
export const DUREE_DEGAT = 60;

function degat(v: Vue, d: Decal): void {
  const { g, K } = v;
  const age = DUREE_DEGAT - d.vie;
  const modele = d.graine % MODELES;
  const n = Math.min(IMAGES, 1 + Math.floor((age / PROPAGE_S) * IMAGES));
  const lave = d.variante === 2;
  const cv = garde(`degat:${modele}:${n}:${lave}`, () => peintDegat(modele, freine(n / IMAGES), lave));
  const [sx, sy] = K.proj(d.x, d.y, 0);
  // il disparaît en se tramant, jamais en transparence
  if (d.vie < 1 && Math.floor(d.vie * 24) % 2) return;
  g.drawImage(cv, Math.round(sx - LARGE / 2), Math.round(sy - HAUT / 2));
  if (lave && age > 0.2)
    for (let i = 0; i < 6; i++) {
      const vie = (age * (0.6 + h(i) * 0.6) + h(i + 9)) % 1;
      px(g, sx + (h(i + 20) - 0.5) * 16, sy - vie * 18, 1, 1, vie < 0.5 ? '#ffe07a' : '#ff8a1a');
    }
}

/** Les morceaux de dalle et de moquette retombés autour : posés sur le sol, avec leur ombre. */
function eclats(v: Vue, d: Decal): void {
  const { g, K } = v;
  const age = DUREE_DEGAT - d.vie;
  if (d.vie < 1) return;
  for (let i = 0; i < 20; i++) {
    const n = i + (d.graine % 997);
    const a = h(n) * Math.PI * 2;
    const vol = clamp01(age / (0.35 + h(n + 3) * 0.45));
    const r = (0.7 + h(n + 5) * 1.5) * freine(vol);
    const [sx, sy] = K.proj(d.x + Math.cos(a) * r * 1.2, d.y + Math.sin(a) * r, 0);
    const z = Math.sin(vol * Math.PI) * (16 + h(n + 7) * 34);
    const t = 1 + Math.floor(h(n + 9) * 4);
    const beton = i % 3 !== 0;
    px(g, sx, sy + Math.ceil(t / 2), t + 1, 1, 'rgba(6,10,36,0.6)');
    px(g, sx, sy - z - t / 2, t, t, beton ? '#77707a' : '#1d4fa4');
    if (t > 1) px(g, sx, sy - z - t / 2, t, 1, beton ? '#cfc8c0' : '#79aef4');
  }
}

/** Les dégâts des super coups sur la piste, dessinés avant les joueurs. */
export function dessineDecals(v: Vue, decals: readonly Decal[]): void {
  const { g, K } = v;
  if (!decals.length) return;
  g.save();
  // le sol cassé reste sur le sol : rien ne déborde sur les vitres, qui sont dessinées par-dessus
  g.beginPath();
  for (const [x, y] of [
    [0, 0],
    [LONG, 0],
    [LONG, LARG],
    [0, LARG],
  ] as const)
    g.lineTo(...K.proj(x, y, 0));
  g.closePath();
  g.clip();
  for (const d of decals) degat(v, d);
  g.restore();
  for (const d of decals) eclats(v, d);
}
