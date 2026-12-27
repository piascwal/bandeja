import { comete, FLAMMES, grosseBalle } from './finale-balle';
import { degrade } from './finale-ciel';
import { anneauChoc, gravats, rayons, volutes } from './finale-feu';
import { bruit, clamp01, encre, freine, garde, h, peint, relief, trame, tremble } from './finale-outils';
import type { FinaleSuper } from './finale-super';
import { disque, px } from './primitives';
import type { Vue } from './vue';

const ROCHES = ['#120c18', '#1e1420', '#33202a', '#4c2e30', '#6e4034'].map(encre);
const SABLE = ['#7a4a3a', '#a86a48'].map(encre);
const LAVES = ['#8a1c10', '#d83a14', '#ff7a1a', '#ffb83a', '#fff2b0'];
const SOL = 0.8;
const SOMMET = 0.47;

/** L'île : le cône ridé du volcan, ses ravines, la plage. Le soir l'éclaire par la gauche. */
function ile(W: number, H: number): HTMLCanvasElement {
  return garde(`ile:${W}:${H}`, () => {
    const sommet = H * SOMMET;
    const sol = H * SOL;
    return peint(W, H, (x, y) => {
      const dx = x - W / 2;
      const demi =
        y < sommet
          ? -1
          : 15 +
            ((y - sommet) / (sol - sommet)) ** 1.7 * W * 0.33 +
            (bruit(y / 7, x > W / 2 ? 8 : 3) - 0.5) * 6;
      if (y >= sol - 1) {
        const plage = W * 0.42 - (y - sol) * 5 + (bruit(y / 3, 9) - 0.5) * 10;
        return Math.abs(dx) < plage && y < sol + 14
          ? SABLE[trame(x, y) + (x < W / 2 ? 0.25 : -0.1) > 0.5 ? 1 : 0]!
          : 0;
      }
      if (Math.abs(dx) > demi) return 0;
      // des ravines qui descendent du cratère
      const cote = dx / demi;
      const ravine = relief(cote * 9, y / 40);
      const l = 0.55 - cote * 0.42 + (ravine - 0.5) * 1.3 + (trame(x, y) - 0.5) * 0.3;
      return ROCHES[Math.max(0, Math.min(4, Math.floor(l * 5)))]!;
    });
  });
}

/** De l'autre côté de la Terre : une île au crépuscule, son volcan qui explose, la balle portée par la lave. */
export function geyser(v: Vue, f: FinaleSuper, debut: number): void {
  const { g, W, H } = v;
  const age = f.t - debut;
  const t = f.t;
  const cx = W / 2;
  const sol = Math.round(H * SOL);
  const sommet = Math.round(H * SOMMET);
  g.drawImage(
    degrade(W, H, ['#160c34', '#33155a', '#7a2468', '#d8485a', '#ff9a4a', '#ffd88a']),
    0,
    Math.round(-H * 0.14),
  );
  for (let i = 0; i < 44; i++)
    if (h(i + Math.floor(t * 4)) > 0.3) px(g, h(i) * W, h(i + 50) * H * 0.35, 1, 1, '#ffffff');
  const [sx, sy] = tremble(t, 1.2 + 7 * (1 - clamp01(age / 0.5)));
  g.translate(sx, sy);
  // le soleil se couche derrière l'île
  disque(g, W * 0.2, sol - 16, 21, '#ff9a5a');
  disque(g, W * 0.2, sol - 16, 18, '#ffe0a0');
  // la fumée noire, éclairée d'en dessous
  volutes(g, cx + 6, sommet - 14, t, {
    n: 16,
    large: 130,
    haut: H * 0.5,
    r: 25,
    clair: '#6a3a4c',
    sombre: '#2c1a34',
    vent: 70,
    force: clamp01(age * 3),
  });
  if (age > 0.25) eclairs(g, W, sommet, t);
  mer(g, W, H, sol, t);
  g.drawImage(ile(W, H), 0, 0);
  palmiers(g, W, sol, t, age);
  coulees(g, cx, sommet, sol, age, t);
  rayons(g, cx, sommet, 230, t, '#ffd27a', 0.4 * clamp01(1 - age / 0.5), 13);
  const e = freine(age / 0.4);
  const haut = sommet - e * (sommet - H * 0.2) + (age > 0.4 ? Math.sin(t * 7) * 4 : 0);
  colonne(g, cx, haut, sommet, t);
  gravats(g, cx, sommet - 4, age, {
    n: 70,
    v: 330,
    g0: 300,
    c: ['#ffb83a', '#ff7a1a', '#fff2b0', '#4c2e30'],
    sol: sol + 4,
    vie: 1.5,
    taille: 5,
  });
  gravats(g, cx, haut + 6, (t * 1.1) % 0.9, {
    n: 26,
    v: 130,
    g0: 330,
    c: LAVES.slice(1),
    vie: 0.9,
    graine: Math.floor((t * 1.1) / 0.9) * 40,
  });
  anneauChoc(g, cx, sommet, age * 760, 0.3, age / 0.6, '#ffffff', 7);
  anneauChoc(g, cx, sommet, age * 480, 0.3, age / 0.7, '#ffc83a', 6);
  // la balle surfe au sommet du geyser
  if (age < 0.4)
    comete(g, (q) => [cx, sommet - freine((age - q) / 0.4) * (sommet - H * 0.2)], 9, t, FLAMMES[2]!, 0.15);
  else grosseBalle(g, cx + Math.sin(t * 5) * 3, haut - 5, 9, t * 6);
  g.globalAlpha = 1 - clamp01(age / 0.2);
  px(g, -20, -20, W + 40, H + 40, '#fffbe0');
  g.globalAlpha = 1;
}

/** La colonne de lave : des langues qui montent, plus claires au centre. */
function colonne(g: CanvasRenderingContext2D, cx: number, haut: number, bas: number, t: number): void {
  for (let couche = 0; couche < 4; couche++) {
    g.fillStyle = LAVES[couche + 1]!;
    for (let y = Math.round(haut); y < bas + 5; y++) {
      const k = (y - haut) / Math.max(1, bas - haut);
      const l = (13 - couche * 3.3) * (0.75 + 0.35 * k) * (0.7 + 0.6 * bruit(y / 7 + t * 26, couche * 5));
      const d = (bruit(y / 12 + t * 14, 40) - 0.5) * 7;
      if (l > 0.5) g.fillRect(Math.round(cx + d - l), y, Math.round(l * 2), 1);
    }
  }
  // la couronne qui retombe de chaque côté
  for (let i = 0; i < 26; i++) {
    const vie = (t * 1.5 + i / 26) % 1;
    const d = i % 2 ? 1 : -1;
    const x = cx + d * (5 + vie * (15 + 20 * h(i)));
    disque(
      g,
      x,
      haut + vie * vie * 60 - Math.sin(vie * 3) * 9,
      Math.round(3.5 * (1 - vie)),
      LAVES[4 - Math.floor(vie * 4)]!,
    );
  }
}

/** Les coulées descendent les flancs en serpentant ; leur croûte sombre laisse voir le feu. */
function coulees(
  g: CanvasRenderingContext2D,
  cx: number,
  y0: number,
  sol: number,
  age: number,
  t: number,
): void {
  const avance = clamp01((age - 0.12) / 0.9);
  for (let i = 0; i < 6; i++) {
    const d = (i - 2.5) / 2.5;
    const fin = y0 + (sol - y0) * avance * (0.65 + 0.35 * h(i + 5));
    for (let y = y0; y < fin; y++) {
      const k = (y - y0) / (sol - y0);
      const x = cx + d * (9 + k ** 1.5 * 100) + (bruit(y / 9, i * 7) - 0.5) * 16 * k;
      const l = Math.round(2 + 3 * (1 - k) + 2 * bruit(y / 5, i + 30));
      px(g, x - l, y, l * 2, 1, '#a8280e');
      px(g, x - l + 1, y, l * 2 - 2, 1, bruit(y / 5 - t * 5, i * 3) > 0.45 ? '#ff8a1a' : '#e04a14');
      if (l > 2) px(g, x - 1, y, 2, 1, bruit(y / 6 - t * 6, i) > 0.55 ? '#fff2b0' : '#ffb83a');
    }
  }
}

function mer(g: CanvasRenderingContext2D, W: number, H: number, sol: number, t: number): void {
  g.drawImage(degrade(W + 40, H - sol + 20, ['#e8785a', '#8a3a6a', '#3a1c56', '#1c1040']), -20, sol - 5);
  for (let i = 0; i < 70; i++) {
    const k = h(i + 5) ** 1.5;
    const x = (h(i) * W + Math.sin(t * 2 + i) * 6) | 0;
    const pres = Math.abs(x - W * 0.2) < 30;
    px(g, x, sol - 3 + k * (H - sol), 4 + k * 14, 1, pres ? '#ffe0a0' : i % 3 ? '#c85a6a' : '#5a2c6a');
  }
}

/** Des palmiers en ombre chinoise, couchés par le souffle. */
function palmiers(g: CanvasRenderingContext2D, W: number, sol: number, t: number, age: number): void {
  const souffle = 1.6 * clamp01(1 - age / 0.9);
  for (const [fx, taille] of [
    [0.15, 1.2],
    [0.21, 0.9],
    [0.8, 1],
    [0.87, 1.3],
  ] as const) {
    const sens = fx < 0.5 ? -1 : 1;
    const penche = sens * (5 + 14 * souffle) + Math.sin(t * 9 + fx * 20) * (1 + 2 * souffle);
    const ht = 34 * taille;
    let x = W * fx;
    for (let i = 0; i < ht; i++) {
      x = W * fx + penche * (i / ht) ** 2;
      px(g, x, sol + 8 - i, 3, 1, i % 4 ? '#1c1020' : '#3a2030');
    }
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI * (0.02 + k * 0.16) + souffle * sens * 0.3;
      for (let i = 0; i < 15 * taille; i++) {
        const y = sol + 8 - ht + Math.sin(a) * i * 0.8 + (i * i) / 26;
        px(g, x + 1 + Math.cos(a) * i, y, 2, 2, k % 2 ? '#1a2a28' : '#142020');
      }
    }
  }
}

/** Des éclairs dans le panache de cendres. */
function eclairs(g: CanvasRenderingContext2D, W: number, y0: number, t: number): void {
  const n = Math.floor(t * 7);
  if (h(n) < 0.5 || (t * 7) % 1 > 0.5) return;
  let x = W * (0.42 + 0.3 * h(n + 3));
  for (let y = 4; y < y0 - 20; y += 5) {
    const x1 = x + (h(n * 13 + y) - 0.5) * 16;
    for (let k = 0; k < 5; k++) px(g, x + ((x1 - x) * k) / 5, y + k, 2, 1, '#ffffff');
    x = x1;
  }
}
