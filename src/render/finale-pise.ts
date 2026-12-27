import { comete, FLAMMES } from './finale-balle';
import { anneauChoc, explosion, gravats, rayons, volutes } from './finale-feu';
import { type Attitude, oiseaux, personnage, surpris } from './finale-foule';
import { clamp01, freine, h, tremble } from './finale-outils';
import { decorPise, tour } from './finale-pise-decor';
import { VOYAGE_FIN_S, type FinaleSuper } from './finale-super';
import { traversee } from './finale-voyage';
import { px } from './primitives';
import type { Vue } from './vue';

/**
 * PISE : la place des Miracles, la tour encore bien droite ; la balle arrive du ciel,
 * la frappe en haut, et la tour se met à pencher (elle oscille, puis reste penchée).
 * Sur la place, la foule des touristes : ils se promènent et photographient la tour,
 * les pigeons s'envolent au choc, tout le monde sursaute, montre du doigt, s'enfuit...
 * puis deux d'entre eux prennent la pose : ils « retiennent » la tour.
 */
const IMPACT = 0.5; // la balle frappe la tour (temps depuis le début du plan)
const PENCHE = 0.19; // l'inclinaison finale (rad) : exagérée, pour qu'on la voie bien
const HAUT_IMPACT = 0.72; // où la balle frappe, en fraction de la hauteur de la tour

/** L'inclinaison de la tour à ce temps : droite, puis elle part, dépasse et oscille avant de se poser. */
export function inclinaisonPise(tau: number): number {
  const age = tau - IMPACT;
  if (age <= 0) return 0;
  return PENCHE * (1 - Math.exp(-age * 5) * Math.cos(age * 13));
}

export function pise(v: Vue, f: FinaleSuper): void {
  const { g, W, H } = v;
  const tau = f.t - VOYAGE_FIN_S;
  const age = tau - IMPACT;
  const sol = Math.round(H * 0.8);
  const pied = W * 0.62;
  const ht = Math.round(H * 0.64);
  const large = Math.round(ht * 0.27);
  const ix = pied;
  const iy = sol - ht * HAUT_IMPACT;
  // au choc, la caméra bondit vers la tour
  const [sx, sy] = tremble(f.t, age < 0 ? 0 : 8 * (1 - clamp01(age / 0.45)));
  const coup = age < 0 ? 0 : 0.14 * (1 - freine(age / 0.45));
  g.translate(ix + sx, iy + sy);
  g.scale(1 + coup, 1 + coup);
  g.translate(-ix, -iy);
  decorPise(g, W, H, sol, f.t);
  // l'ombre de la tour sur la pelouse, puis la tour, tournée autour de son pied
  const ang = inclinaisonPise(tau);
  for (let i = 0; i < 13; i++)
    px(g, pied - 8 - i * 7, sol + 3 + i, large + 10, 1, i % 2 ? '#1f7038' : '#2a7a3c');
  g.save();
  g.translate(Math.round(pied + large / 2), sol + 3);
  g.rotate(ang);
  const im = tour(large, ht);
  g.drawImage(im, Math.round(-im.width / 2), -im.height);
  if (age >= 0) fissures(g, large, ht);
  g.restore();
  if (age >= 0) {
    volutes(g, pied + large * 0.7, sol + 5, f.t, {
      n: 20,
      large: 110,
      haut: 20,
      r: 8,
      clair: '#fff6e4',
      sombre: '#c8b89a',
      force: clamp01(age * 6) * clamp01(1.5 - age * 1.1),
    });
    gravats(g, pied + large, sol, age, {
      n: 26,
      v: 130,
      g0: 420,
      c: ['#46a44a', '#6a4a34', '#8a6a4a'],
      sol: sol + 12,
      graine: 70,
    });
  }
  oiseaux(g, W * 0.48, sol + 16, 12, age < 0 ? -1 : age, f.t);
  foule(g, W, sol, tau, age, f.t, Math.max(1, Math.round((H / 200) * 1.5)));
  // la balle : du ciel en haut à gauche jusqu'au flanc de la tour, puis elle rebondit et repart
  const pos = (t: number): [number, number] => {
    if (t <= IMPACT) {
      const k = Math.max(-0.4, t / IMPACT);
      return [-20 + (ix + 20) * k, H * 0.02 + (iy - H * 0.02) * k * Math.abs(k)];
    }
    const a = t - IMPACT;
    return [ix - a * 300, iy - a * 250 + a * a * 60];
  };
  if (age >= 0) {
    rayons(g, ix, iy, 150, f.t, '#ffffff', 0.7 * clamp01(1 - age / 0.3));
    anneauChoc(g, ix, iy, 8 + age * 330, 0.8, age / 0.5, '#ffffff', 6);
    anneauChoc(g, ix, iy, 5 + age * 200, 0.8, age / 0.6, '#ffd27a', 5);
    explosion(g, ix, iy, age, 26, 0.5, 3, ['#ffffff', '#fff6e0', '#ffe0a0', '#ece2cc', '#cdbfa4', '#a08e7c']);
    gravats(g, ix, iy, age, {
      n: 60,
      v: 230,
      g0: 460,
      c: ['#fffaf0', '#cdbfa4', '#a08e7c'],
      sol: sol + 16,
      vie: 1.6,
      taille: 6,
    });
  }
  // après le rebond, la queue ne retraverse pas la tour
  if (age < 1)
    comete(g, (q) => pos(age >= 0 ? Math.max(IMPACT, tau - q) : tau - q), 7, f.t, FLAMMES[4]!, 0.2);
  if (age >= 0 && age < 0.05) {
    g.globalAlpha = 0.95;
    px(g, -W, -H, W * 3, H * 3, '#ffffff');
    g.globalAlpha = 1;
  }
  // les flashs des photographes, quand la pose est prise
  if (age > 0.95) flash(g, W * 0.92, sol + 12, (age - 0.95) % 0.4);
  g.setTransform(1, 0, 0, 1, 0, 0);
  traversee(g, W, H, 1 - tau / 0.28, 1);
}

/** Le marbre éclaté à l'endroit du choc. */
function fissures(g: CanvasRenderingContext2D, l: number, ht: number): void {
  const y = -ht * HAUT_IMPACT;
  const x = -l / 2;
  px(g, x, y - 5, 4, 11, '#4a3c44');
  px(g, x + 3, y - 3, 3, 7, '#6a5650');
  for (let n = 0; n < 4; n++) {
    let py = y;
    for (let i = 0; i < 15 - n; i++) {
      py += (n - 1.5) * 0.9 + (h(i + n * 20) - 0.5) * 2;
      px(g, x + 5 + i, py, 1, 1, '#4a3c44');
    }
  }
}

/** Un flash d'appareil photo : une étoile blanche, brève. */
function flash(g: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  const r = Math.round(12 * clamp01(1 - t / 0.14));
  if (r <= 0) return;
  px(g, x - r, y, r * 2 + 1, 1, '#ffffff');
  px(g, x, y - r, 1, r * 2 + 1, '#ffffff');
  px(g, x - r / 3, y - r / 3, (r * 2) / 3 + 1, (r * 2) / 3 + 1, '#ffffff');
}

/**
 * Les touristes de la place : [graine, position (fraction de W), recul sous l'horizon, attitude
 * avant le choc, après le choc, regard, vitesse avant et après (px/s)]. Rangés du fond vers le devant.
 */
const FOULE: [number, number, number, Attitude, Attitude, 1 | -1, number, number][] = [
  [8, 0.97, 8, 'marche', 'pointe', -1, -8, 0],
  [6, 0.36, 10, 'marche', 'bras', 1, 7, 0],
  [11, 0.5, 12, 'debout', 'court', 1, 0, -40],
  [1, 0.8, 14, 'photo', 'bras', -1, 0, 0],
  [2, 0.84, 15, 'debout', 'pointe', -1, 0, 0],
  [12, 0.1, 16, 'marche', 'pointe', 1, 10, 0],
  [3, 0.44, 20, 'marche', 'court', 1, 9, -45],
  [9, 0.66, 22, 'photo', 'bras', -1, 0, 0],
  [7, 0.56, 26, 'debout', 'bras', 1, 0, 0],
  [13, 0.25, 28, 'photo', 'photo', 1, 0, 0],
];
/** Les deux qui prennent la pose une fois la tour penchée, et celui qui les photographie. */
const POSE: [number, number, number, Attitude, 1 | -1][] = [
  [4, 0.76, 30, 'retient', -1],
  [14, 0.8, 31, 'retient', -1],
  [5, 0.92, 32, 'photo', -1],
];

function foule(
  g: CanvasRenderingContext2D,
  W: number,
  sol: number,
  tau: number,
  age: number,
  t: number,
  e: number,
): void {
  for (const [n, fx, dy, avant, apres, sens, v0, v1] of FOULE) {
    const choc = age > 0.12 + h(n) * 0.15;
    const x = W * fx + v0 * Math.min(tau, 0.5 + age) + (choc ? v1 * (age - 0.12) : 0);
    personnage(g, x, sol + dy, n, choc ? apres : avant, t, choc && v1 < 0 ? -1 : sens, e);
    if (choc && apres !== 'court' && apres !== 'photo') surpris(g, x, sol + dy, t, n, e);
  }
  // la pose : ils arrivent en marchant, puis « retiennent » la tour
  if (age > 0.5)
    for (const [n, fx, dy, attitude, sens] of POSE) {
      const arrive = Math.min(1, (age - 0.5) / 0.35);
      const x = W * fx + (1 - arrive) * 40;
      personnage(g, x, sol + dy, n, arrive < 1 ? 'marche' : attitude, t, sens, e);
    }
}
