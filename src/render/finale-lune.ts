import { comete, FLAMMES, grosseBalle } from './finale-balle';
import { espace } from './finale-ciel';
import { anneauChoc, explosion, gravats, rayons, volutes } from './finale-feu';
import { astronaute, moduleLunaire } from './finale-figurants';
import { globe } from './finale-globe';
import { clamp01, encre, freine, garde, h, peint, relief, trame, tremble } from './finale-outils';
import { ASCENSION_FIN_S, type FinaleSuper } from './finale-super';
import { px } from './primitives';
import { texte } from './police';
import type { Vue } from './vue';

/** La balle s'écrase sur la lune à ce moment du plan : avant, elle arrive ; après, elle laisse son cratère. */
const IMPACT_S = 0.6;
const HORIZON = 0.6;
/** Où la balle s'écrase (fractions de l'écran). */
export const CRATERE_LUNE = { x: 0.6, y: 0.8 };

const ROCHE = ['#1c1d30', '#3c3d56', '#686a84', '#9a9cb2', '#c8cad8', '#f0f1f8'].map(encre);
const POUSSIERE = ['#ffffff', '#fff2c8', '#ffc86a', '#c8b4b0', '#9a9cb2', '#686a84', '#3c3d56'];
const ECLATS = ['#f0f1f8', '#9a9cb2', '#686a84', '#ffb04a'];

const horizon = (x: number, W: number, H: number): number =>
  H * HORIZON + ((x - W / 2) / W) ** 2 * H * 0.24 - relief(x / 34, 3) * 9;

/** Le sol de la lune : poussière tramée, collines, cratères éclairés par la gauche. Peint une fois. */
function sol(W: number, H: number): HTMLCanvasElement {
  const crateres = Array.from({ length: 26 }, (_, i) => {
    const k = h(i + 130) ** 1.4;
    return { x: h(i + 100) * W, k, r: (3 + h(i + 160) ** 2 * 26) * (0.35 + k) };
  }).filter((c) => Math.abs(c.x - CRATERE_LUNE.x * W) > 40 + c.r || c.k < 0.12);
  return garde(`lune:${W}:${H}`, () =>
    peint(W + 24, H + 24, (i, j) => {
      const x = i - 12;
      const y = j - 12;
      const y0 = horizon(x, W, H);
      if (y < y0) return 0;
      const k = (y - y0) / (H - H * HORIZON);
      let l = 0.62 - k * 0.16 + (relief(x / (9 + k * 30), k * 7) - 0.5) * 0.42;
      if (y - y0 < 2) l += 0.3;
      for (const c of crateres) {
        const dy = (y - (horizon(c.x, W, H) + 6 + c.k * H * 0.36)) / 0.36;
        const dx = x - c.x;
        const d = Math.hypot(dx, dy) / c.r;
        if (d < 1) l += (dx / c.r) * 0.42 - 0.26 + d * 0.1;
        else if (d < 1.22) l += 0.24 - (dx / c.r) * 0.2;
      }
      return ROCHE[Math.max(0, Math.min(5, Math.floor(l * 5 + trame(x, y))))]!;
    }),
  );
}

/**
 * La LUNE : une mission y est déjà posée. La balle tombe du ciel en feu sous les yeux d'un astronaute, creuse un
 * cratère incandescent, et le souffle envoie l'astronaute flotter dans la faible pesanteur.
 */
export function lune(v: Vue, f: FinaleSuper): void {
  const { g, W, H } = v;
  const tau = f.t - ASCENSION_FIN_S;
  const age = tau - IMPACT_S;
  const bx = W * CRATERE_LUNE.x;
  const by = H * CRATERE_LUNE.y;
  espace(g, W, H, f.t, tau * 8);
  const [sx, sy] = tremble(f.t, age < 0 ? 0 : 9 * (1 - clamp01(age / 0.55)));
  // au choc, l'image bondit vers l'impact puis recule
  const coup = age < 0 ? 0 : 0.12 * (1 - freine(age / 0.5));
  g.translate(bx + sx, by + sy);
  g.scale(1 + coup, 1 + coup);
  g.translate(-bx, -by);
  globe(26, 15, [-1, 0.5, 0.7]).dessine(g, W * 0.2, H * 0.24, -40 - f.t * 14, f.t * 10);
  g.drawImage(sol(W, H), -12, -12);
  mission(g, W, H, tau, age, f.t);
  if (age < 0) {
    const pos = (q: number): [number, number] => {
      const k = Math.max(-0.2, (tau - q) / IMPACT_S);
      return [bx + (1 - k) * W * 0.3, by - (1 - k * Math.abs(k)) * (H * 1.02)];
    };
    // la lueur de la balle se rapproche au sol
    const k = clamp01(tau / IMPACT_S);
    g.globalAlpha = 0.35 * k;
    for (let d = 0; d < 9; d++) px(g, bx - (9 - d) * 6 * k, by - 9 + d * 2, (9 - d) * 12 * k, 2, '#ffb04a');
    g.globalAlpha = 1;
    comete(g, pos, 6 + 5 * k, f.t, FLAMMES[1]!, 0.2);
    return;
  }
  impact(g, W, H, bx, by, age, f.t);
}

function impact(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  bx: number,
  by: number,
  age: number,
  t: number,
): void {
  const creuse = freine(age / 0.25);
  const r = 30 * creuse;
  // le cratère : son bord relevé, sa paroi sombre, le fond en fusion qui refroidit
  const chaud = clamp01(1.25 - age * 0.62);
  for (const [k, c, dy] of [
    [1.18, '#dfe0ea', -2],
    [1.08, '#686a84', 1],
    [0.95, '#1c1d30', 0],
    [0.75, '#6a1c18', 2],
    [0.6, '#d8401a', 2],
    [0.42, '#ffb43a', 3],
  ] as const) {
    if (k < 0.8) g.globalAlpha = chaud;
    g.fillStyle = c;
    const l = r * k;
    for (let y = -Math.round(l * 0.38); y <= l * 0.38; y++) {
      const w = Math.round(l * Math.sqrt(Math.max(0, 1 - (y / (l * 0.38 + 0.5)) ** 2)));
      g.fillRect(Math.round(bx) - w, Math.round(by) + y + dy, w * 2, 1);
    }
  }
  g.globalAlpha = 1;
  rayons(g, bx, by, 190, t, '#ffe0a0', 0.5 * clamp01(1 - age / 0.35));
  anneauChoc(g, bx, by, 20 + age * 420, 0.3, age / 0.75, '#ffffff', 6);
  anneauChoc(g, bx, by, 12 + age * 250, 0.3, age / 0.9, '#ffc86a', 5);
  anneauChoc(g, bx, by, 8 + age * 150, 0.3, age / 1.1, '#9a9cb2', 5);
  volutes(g, bx, by, t, {
    n: 12,
    large: 90,
    haut: 46,
    r: 13,
    clair: '#b4b5c6',
    sombre: '#686a84',
    force: clamp01(age * 5) * clamp01(1.7 - age),
  });
  explosion(g, bx, by - 8, age, 44, 0.8, 5, POUSSIERE);
  // les débris montent très haut et retombent lentement : la pesanteur est faible
  gravats(g, bx, by - 4, age, { n: 80, v: 210, g0: 120, c: ECLATS, sol: H * 0.93, vie: 2.4, taille: 5 });
  // la balle, intacte au fond du cratère
  if (age > 0.3) {
    const saute = Math.abs(Math.sin(clamp01((age - 0.3) / 0.6) * Math.PI)) * 12;
    grosseBalle(g, bx, by - 4 - saute, 7, saute > 0 ? age * 6 : 3.4);
    const e = 0.5 + 0.5 * Math.sin(t * 9);
    if (age > 0.9 && e > 0.35) {
      px(g, bx + 5, by - 16 - e * 3, 1, 5 + e * 6, '#ffffff');
      px(g, bx + 3 - e * 3, by - 13, 5 + e * 6, 1, '#ffffff');
    }
  }
  if (age < 0.07) {
    g.globalAlpha = 0.95;
    px(g, -20, -20, W + 40, H + 40, '#ffffff');
    g.globalAlpha = 1;
  }
}

/** Le module, son drapeau et l'astronaute : il voit venir la balle, puis s'envole en tournoyant. */
function mission(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  tau: number,
  age: number,
  t: number,
): void {
  const y = H * 0.72;
  const im = moduleLunaire();
  const saut = age > 0.12 ? Math.abs(Math.sin((age - 0.12) * 5)) * 7 * clamp01(1 - (age - 0.12) / 1.3) : 0;
  px(g, W * 0.27 - 24, y + 1, 50, 2, '#2c2d44');
  g.drawImage(
    im,
    Math.round(W * 0.27 - im.width),
    Math.round(y - im.height * 2 + 3 - saut),
    im.width * 2,
    im.height * 2,
  );
  // le drapeau : une balle jaune sur fond bleu
  const dx = Math.round(W * 0.37);
  const penche =
    age > 0.1 ? Math.round(5 * Math.sin((age - 0.1) * 14) * clamp01(1 - age / 1.4) - 4 * clamp01(age)) : 0;
  for (let i = 0; i < 26; i++) px(g, dx + Math.round((penche * i) / 26), y + 4 - i, 1, 1, '#e8eaf4');
  px(g, dx + penche + 1, y - 22, 17, 10, '#2a6be0');
  px(g, dx + penche + 1, y - 22, 17, 1, '#7fb0ff');
  px(g, dx + penche + 7, y - 20, 5, 6, '#e4ff3a');
  const ax = W * 0.45;
  if (age < 0.08) {
    astronaute(g, ax, y - (tau > 0.25 ? Math.abs(Math.sin(t * 16)) * 3 : 0), { affole: tau > 0.25, e: 2 });
    if (tau > 0.25 && Math.floor(t * 8) % 3) texte(g, '!', ax, y - 32, '#ff5a5a', 2, 'c');
  } else {
    const a = age - 0.08;
    astronaute(g, ax - a * 46, y - a * 78 + a * a * 21, { affole: true, angle: -a * 3.4, e: 2 });
  }
}
