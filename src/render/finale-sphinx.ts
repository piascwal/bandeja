import { comete, FLAMMES, grosseBalle } from './finale-balle';
import { anneauChoc, explosion, gravats, rayons, traitsRadiaux, volutes } from './finale-feu';
import { type Attitude, chameau, personnage, surpris } from './finale-foule';
import { clamp01, freine, h, lisse, tremble } from './finale-outils';
import { decorDesert, nezSphinx, profilSphinx, SPHINX_PROFIL, teteSphinx, TETE } from './finale-sphinx-decor';
import { VOYAGE_FIN_S, type FinaleSuper } from './finale-super';
import { traversee } from './finale-voyage';
import { texte } from './police';
import { px } from './primitives';
import type { Vue } from './vue';

/**
 * SPHINX : deux plans. D'abord le désert de Gizeh, les pyramides, le Sphinx couché avec son nez ; une comète file
 * dans le ciel. Puis le gros plan sur son visage : il louche sur la balle qui grossit droit sur lui... et elle lui
 * casse le nez, qui part en tournoyant. Il n'en revient pas.
 */
const GROS_PLAN = 0.55; // le passage au gros plan (temps depuis le début du plan)
const ETONNE = 0.75; // il ouvre grand les yeux
const IMPACT = 1.0; // la balle casse le nez
const SABLES = ['#fff0b8', '#deb060', '#c08a40', '#96602c'];

export function sphinx(v: Vue, f: FinaleSuper): void {
  const tau = f.t - VOYAGE_FIN_S;
  if (tau < GROS_PLAN) desert(v, f, tau);
  else visage(v, f, tau);
}

/** Le plan large : la caméra glisse vers le Sphinx ; la balle, encore loin, traverse le ciel. */
function desert(v: Vue, f: FinaleSuper, tau: number): void {
  const { g, W, H } = v;
  const sol = Math.round(H * 0.74);
  const k = clamp01(tau / GROS_PLAN);
  // à la fin du plan, on fonce sur son visage
  const fonce = clamp01((k - 0.72) / 0.28) ** 2;
  const im = profilSphinx();
  const x0 = Math.round(W * 0.03 - 10 * k);
  const y0 = sol + 14 - im.height;
  const vx = x0 + SPHINX_PROFIL.visage[0];
  const vy = y0 + SPHINX_PROFIL.visage[1];
  const zoom = 1 + fonce * 2.6;
  g.save();
  g.translate(vx + (W / 2 - vx) * fonce, vy + (H / 2 - vy) * fonce);
  g.scale(zoom, zoom);
  g.translate(-vx, -vy);
  decorDesert(g, W, H, sol, f.t, k * 6);
  for (let i = 0; i < 9; i++) px(g, x0 + 10 + i, sol + 12 + i, im.width + 20 - i * 3, 1, '#96602c');
  g.drawImage(im, x0, y0);
  visiteurs(g, W, sol, tau, f.t, Math.max(1, Math.round((H / 200) * 1.3)));
  const pos = (q: number): [number, number] => {
    const p = (tau - q) / GROS_PLAN;
    return [W * 1.05 - (W * 1.05 - vx - 30) * p, H * 0.02 + (vy - H * 0.02) * p * Math.abs(p)];
  };
  comete(g, pos, 5, f.t, FLAMMES[5]!, 0.2);
  g.restore();
  traversee(g, W, H, 1 - tau / 0.28, 1);
}

/** Un chameau, un guide et son drapeau, son groupe qui photographie ; ils voient passer la comète. */
function visiteurs(
  g: CanvasRenderingContext2D,
  W: number,
  sol: number,
  tau: number,
  t: number,
  e: number,
): void {
  chameau(g, W * 0.86 - tau * 14, sol + 14, t, -1, e);
  const voit = tau > 0.22;
  const gx = W * 0.6;
  px(g, gx + 5 * e, sol + 26 - 18 * e, e, 14 * e, '#5a4a3a');
  px(g, gx + 6 * e, sol + 26 - 18 * e, 6 * e, 4 * e, Math.floor(t * 6) % 2 ? '#ff5a5a' : '#ff7a5a');
  personnage(g, gx, sol + 26, 21, voit ? 'pointe' : 'debout', t, voit ? 1 : -1, e);
  for (const [n, fx, dy, attitude] of [
    [22, 0.65, 28, 'photo'],
    [23, 0.7, 24, 'debout'],
    [24, 0.75, 30, 'photo'],
    [25, 0.8, 26, 'debout'],
    [26, 0.95, 20, 'marche'],
  ] as [number, number, number, Attitude][]) {
    const x = W * fx - (attitude === 'marche' ? tau * 12 : 0);
    const leve = voit && h(n) < 0.7;
    personnage(g, x, sol + dy, n, leve ? 'pointe' : attitude, t, leve ? 1 : -1, e);
    if (leve) surpris(g, x, sol + dy, t, n, e);
  }
}

/** Le gros plan : les yeux qui s'écarquillent et louchent, la balle qui arrive, le nez qui saute. */
function visage(v: Vue, f: FinaleSuper, tau: number): void {
  const { g, W, H } = v;
  const age = tau - IMPACT;
  const cx = W / 2;
  const cy = Math.round(H * 0.56);
  const [sx, sy] = tremble(f.t, age < 0 ? 0 : 10 * (1 - clamp01(age / 0.5)));
  const approche =
    1 + 0.1 * lisse((tau - GROS_PLAN) / 0.45) + (age < 0 ? 0 : 0.22 * (1 - freine(age / 0.5)) - 0.05);
  g.save();
  g.translate(cx + sx, cy + sy);
  g.scale(approche, approche);
  g.translate(-cx, -cy);
  decorDesert(g, W, H, Math.round(H * 0.86), f.t);
  // la tête, renversée en arrière par le choc puis qui revient
  const recul = age < 0 ? 0 : Math.round(-7 * Math.exp(-age * 5) * Math.cos(age * 14));
  g.translate(cx, cy + recul);
  g.drawImage(teteSphinx(), -TETE.x, -TETE.y);
  cobra(g);
  traits(g, tau, age);
  g.restore();
  badauds(g, W, H, tau, f.t);
  const surprise = clamp01((tau - ETONNE) / 0.08);
  if (surprise > 0 && age < 0) texte(g, '!', cx + 62, cy - 88 - (1 - surprise) * 10, '#ff3b3b', 4, 'c');
  const ny = cy - 8;
  if (age < 0) {
    const k = clamp01((tau - GROS_PLAN) / (IMPACT - GROS_PLAN));
    traitsRadiaux(g, W, H, cx, ny, f.t, k, '#fff6d8');
    // vue de face : un halo de feu, et la balle qui grossit
    const r = 2 + 17 * k ** 3;
    const halo = [FLAMMES[5]![0], FLAMMES[5]![1], FLAMMES[5]![2]];
    halo.forEach((c, n) => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + f.t * 7;
        const d = r * (0.55 - n * 0.14) * (0.7 + 0.6 * h(i + Math.floor(f.t * 30)));
        grosDisque(g, cx + Math.cos(a) * d, ny + Math.sin(a) * d, r * (0.95 - n * 0.12), c);
      }
    });
    grosseBalle(g, cx, ny, r, f.t * 14);
    return;
  }
  choc(g, W, H, cx, ny, age, f.t);
}

function grosDisque(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string): void {
  g.fillStyle = c;
  for (let dy = -Math.round(r); dy <= r; dy++) {
    const l = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
    g.fillRect(Math.round(x) - l, Math.round(y) + dy, l * 2 + 1, 1);
  }
}

function cobra(g: CanvasRenderingContext2D): void {
  px(g, -4, -72, 8, 18, '#deb060');
  px(g, 2, -72, 2, 18, '#96602c');
  px(g, -6, -82, 12, 12, '#f2d088');
  px(g, 3, -82, 3, 12, '#c08a40');
  px(g, -4, -78, 2, 2, '#c8342a');
  px(g, 2, -78, 2, 2, '#c8342a');
}

/** Ce qui bouge sur le visage : sourcils, yeux, nez, bouche, sueur. */
function traits(g: CanvasRenderingContext2D, tau: number, age: number): void {
  const peur = clamp01((tau - ETONNE) / 0.08);
  const sonne = age > 0.35;
  for (const d of [-1, 1]) {
    const ox = d * 17;
    const oy = -28;
    const haut = Math.round(3 + peur * 7);
    // le sourcil monte, l'œil s'ouvre ; la pupille rétrécit et louche sur la balle
    for (let i = -10; i <= 10; i++)
      px(g, ox + i, oy - 12 - peur * 7 + (Math.abs(i) > 7 ? 1 : 0), 1, 3, '#5a3018');
    for (let y = -haut; y <= haut; y++) {
      const l = Math.round(10 * Math.sqrt(1 - (y / (haut + 0.6)) ** 2));
      px(g, ox - l - 1, oy + y, l * 2 + 2, 1, '#3a2010');
      if (Math.abs(y) < haut) px(g, ox - l, oy + y, l * 2, 1, y < -haut + 2 ? '#d8d0c0' : '#fffdf4');
    }
    const p = peur > 0.5 ? 2 : 3;
    const louche = Math.round(-d * 5 * peur * (age < 0 ? 1 : 1 - clamp01(age / 0.3)));
    if (sonne && Math.floor(tau * 5) % 7 === 0) px(g, ox - 10, oy - haut, 21, haut * 2 + 1, '#c08a40');
    else {
      px(g, ox - p + louche, oy - p + 1, p * 2 + 1, p * 2 + 1, '#1a1008');
      px(g, ox - p + louche + 1, oy - p + 2, 2, 2, '#ffffff');
    }
    // le trait de khôl
    for (let i = 0; i < 12; i++) px(g, ox + d * (11 + i), oy + 2 + (i >> 2), 1, 2, '#2f5f80');
  }
  if (age < 0) g.drawImage(nezSphinx(), -9, -22);
  else moignon(g);
  const b = Math.round(peur * (age < 0 ? 8 : 6));
  px(g, -14 + b / 2, 17, 28 - b, 3 + b, '#3a1a10');
  px(g, -14 + b / 2, 16, 28 - b, 1, '#96602c');
  if (b > 3) px(g, -8, 17 + b, 16, 3, '#c85a4a');
  px(g, -10, 22 + b, 20, 2, '#fff0b8');
  if (peur > 0 && age < 0)
    for (const [x, d] of [
      [-41, 0],
      [40, 0.4],
    ] as const) {
      const y = -46 + ((tau * 60 + d * 30) % 34);
      px(g, x, y, 3, 4, '#bfe6ff');
      px(g, x + 1, y - 2, 1, 2, '#ffffff');
    }
}

/** Ce qui reste du nez : la pierre à vif, dentelée, et des fissures qui courent sur le visage. */
function moignon(g: CanvasRenderingContext2D): void {
  for (let y = -16; y < 7; y++) {
    const l = Math.round(4 + ((y + 16) / 23) * 5 + (h(y + 80) - 0.5) * 4);
    px(g, -l - 1, y, l * 2 + 2, 1, '#6a3f24');
    px(g, -l + 1, y, l * 2 - 2, 1, y % 5 < 2 ? '#fff0b8' : '#f2d088');
  }
  px(g, -4, 2, 3, 3, '#3a2010');
  px(g, 2, 2, 3, 3, '#3a2010');
  for (let n = 0; n < 6; n++) {
    const a = [-2.6, -2.1, -0.9, -0.4, 0.6, 2.5][n]!;
    let x = Math.cos(a) * 7;
    let y = Math.sin(a) * 9 - 6;
    for (let i = 0; i < 18; i++) {
      const b = a + (h(i * 3 + n * 50) - 0.5) * 2;
      x += Math.cos(b);
      y += Math.sin(b);
      px(g, x, y, 1, 1, '#5a3018');
    }
  }
}

function choc(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  x: number,
  y: number,
  age: number,
  t: number,
): void {
  rayons(g, x, y, 260, t, '#fff6d8', 0.65 * clamp01(1 - age / 0.35), 14);
  anneauChoc(g, x, y, 10 + age * 520, 0.8, age / 0.5, '#ffffff', 8);
  anneauChoc(g, x, y, 6 + age * 300, 0.8, age / 0.65, '#ffb04a', 6);
  explosion(g, x, y, age, 42, 0.5, 33, ['#ffffff', '#fff6d8', '#ffe0a0', '#deb060', '#c08a40', '#96602c']);
  gravats(g, x, y, age, { n: 90, v: 330, g0: 480, c: SABLES, sol: H * 0.95, vie: 1.6, taille: 6 });
  volutes(g, x, H * 0.97, t, {
    n: 26,
    large: W * 0.8,
    haut: 18,
    r: 9,
    clair: '#fff0c8',
    sombre: '#d8a860',
    force: clamp01(age * 4) * clamp01(1.5 - age),
  });
  // le nez s'envole vers nous en tournoyant, puis retombe et rebondit dans le sable
  const im = nezSphinx();
  const vol = Math.min(age, 0.78);
  const nx = x - vol * 185;
  const bond = age > 0.78 ? Math.abs(Math.sin((age - 0.78) * 9)) * 10 * clamp01(1 - (age - 0.78) / 0.5) : 0;
  const ny = Math.min(H * 0.86, y - vol * 250 + vol * vol * 480) - bond;
  const e = 1 + Math.sin(clamp01(vol / 0.78) * Math.PI) * 0.9;
  g.save();
  g.translate(Math.round(nx), Math.round(ny));
  g.rotate(vol * 12);
  g.drawImage(im, (-im.width / 2) * e, (-im.height / 2) * e, im.width * e, im.height * e);
  g.restore();
  if (age < 0.7)
    comete(
      g,
      (q) => [x + Math.max(0, age - q) * 340, y - Math.max(0, age - q) * 270],
      8 + age * 6,
      t,
      FLAMMES[5]!,
      0.14,
    );
  if (age < 0.06) {
    g.globalAlpha = 0.95;
    px(g, 0, 0, W, H, '#ffffff');
    g.globalAlpha = 1;
  }
}

/** Les touristes au pied du gros plan : ils photographient, montrent la balle, puis fuient le nez qui tombe. */
function badauds(g: CanvasRenderingContext2D, W: number, H: number, tau: number, t: number): void {
  const age = tau - IMPACT;
  for (const [n, fx] of [
    [31, 0.1],
    [32, 0.16],
    [33, 0.23],
    [34, 0.74],
    [35, 0.8],
    [36, 0.88],
  ] as const) {
    const gauche = fx < 0.5;
    const fuite: 1 | -1 = gauche ? -1 : 1;
    const x = W * fx + (age > 0 ? fuite * age * (60 + h(n) * 40) : 0);
    const attitude: Attitude = age > 0.05 ? 'court' : tau > ETONNE ? 'pointe' : 'photo';
    personnage(g, x, H - 10, n, attitude, t, attitude === 'court' ? fuite : gauche ? 1 : -1, 2);
    if (tau > ETONNE) surpris(g, x, H - 10, t, n, 2);
  }
}
