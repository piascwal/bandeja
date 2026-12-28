import { comete, FLAMMES, grosseBalle } from './finale-balle';
import { anneauChoc, explosion, gravats, rayons, voile, volutes } from './finale-feu';
import { personnage } from './finale-foule';
import { iceberg } from './finale-iceberg';
import { ecume, nuitEnMer } from './finale-mer';
import { dechirure, moitieNavire, navire } from './finale-navire';
import { clamp01, freine, h, lisse, tremble } from './finale-outils';
import { RYTHME_FINALE, VOYAGE_FIN_S, type FinaleSuper } from './finale-super';
import { collision, croisiere, vigie } from './finale-titanic-suspense';
import { paquebot, reflets } from './finale-paquebot';
import { traversee } from './finale-voyage';
import { px } from './primitives';
import type { Vue } from './vue';

/**
 * TITANIC : la vérité sur l'iceberg, montée comme un film. La croisière dans la nuit ; la vigie qui voit la glace et
 * sonne ; le pont avant, où l'on croit la collision certaine ; l'iceberg qui passe à un cheveu, et la joie à bord.
 * Silence. Puis une étoile grossit dans le ciel : c'est la balle, et c'est elle qui casse le Titanic en deux.
 */
const VIGIE_S = 2.3;
const COLLISION_S = 3.9;
const OUF_S = 6.8;
/** la balle frappe le pont ; une seconde plus tard la coque cède */
const COUP_S = 9.5;
const SEP_S = 10.3;

export function titanic(v: Vue, f: FinaleSuper): void {
  const { g, W, H } = v;
  const s = (f.t - VOYAGE_FIN_S) / RYTHME_FINALE;
  const t = s;
  if (s < VIGIE_S) croisiere(g, W, H, s, t);
  else if (s < COLLISION_S) vigie(g, W, H, s - VIGIE_S, t);
  else if (s < OUF_S) collision(g, W, H, s - COLLISION_S, t);
  else naufrage(g, W, H, s, t);
  // un plan chasse l'autre par un battement de noir
  for (const c of [VIGIE_S, COLLISION_S, OUF_S])
    if (Math.abs(s - c) < 0.07) {
      g.fillStyle = voile(g, '#000000', 1 - Math.abs(s - c) / 0.09);
      g.fillRect(0, 0, W, H);
    }
  g.setTransform(1, 0, 0, 1, 0, 0);
  traversee(g, W, H, 1 - s / 0.45, 1);
}

/** Le dernier plan, de profil : l'iceberg évité de justesse, la joie, puis la balle, la cassure et le naufrage. */
function naufrage(g: CanvasRenderingContext2D, W: number, H: number, s: number, t: number): void {
  const age = s - COUP_S;
  const hy = Math.round(H * 0.56);
  const wl = hy + Math.round(H * 0.15);
  const L = Math.round(W * 0.7);
  const n = navire(L);
  // il finit de dépasser l'iceberg, puis file sur son erre
  const x = W * 0.12 + W * 0.1 * freine((s - OUF_S) / 2.6) - W * 0.08;
  const xb = Math.round(L * 0.5);
  const cx = x + xb;
  const cy = wl - L * 0.16;
  const [dx, dy] = tremble(
    t,
    age < 0 ? 0 : 11 * (1 - clamp01(age / 0.7)) + (s > SEP_S ? 3 * (1 - clamp01((s - SEP_S) / 1.2)) : 0),
  );
  // la caméra se resserre sur le point d'impact pendant que la balle tombe
  const serre = 1 + 0.22 * lisse((s - 8.4) / 1) * (1 - lisse((age - 0.12) / 0.5));
  g.save();
  g.translate(W / 2 + dx, H / 2 + dy);
  g.scale(serre, serre);
  g.translate(-W / 2, -H / 2);
  nuitEnMer(g, W, H, hy, t, { lune: W * 0.14, dx: (s - OUF_S) * 8 });
  const berg = iceberg(W * 0.4, H * 0.42);
  const passe = lisse((s - OUF_S) / 2.4);
  g.drawImage(berg, Math.round(W * (0.5 - passe * 0.62)), hy + 9 - berg.height);
  if (s < SEP_S) {
    paquebot(g, x, wl, L, t, s > OUF_S + 0.5 && s < 8.6);
    if (age > 0) plaie(g, cx, wl, L, age);
  } else casse(g, n, x, wl, xb, s - SEP_S, t);
  etoile(g, W, cx, cy, s, t);
  if (age >= 0) choc(g, cx, cy, wl, age, s - SEP_S, t);
  if (age > 1.1) rescapes(g, W, H, age, t);
  g.restore();
  if (age >= 0 && age < 0.09) px(g, 0, 0, W, H, '#ffffff');
}

/** L'étoile qui grossit : un point qui scintille, puis la comète qui tombe au ralenti sur le pont ; la balle flotte. */
function etoile(g: CanvasRenderingContext2D, W: number, cx: number, cy: number, s: number, t: number): void {
  const DEBUT = 8.1;
  const x0 = W * 0.86;
  const y0 = 24;
  if (s < DEBUT || s > COUP_S) return;
  const pos = (q: number): [number, number] => {
    const k = clamp01((q - DEBUT - 0.5) / (COUP_S - DEBUT - 0.5)) ** 2.4;
    return [x0 + (cx - x0) * k, y0 + (cy - y0) * k];
  };
  const k = clamp01((s - DEBUT) / (COUP_S - DEBUT));
  if (k < 0.4) {
    const r = Math.round(3 + 9 * Math.abs(Math.sin(k * 14)));
    px(g, x0 - r, y0, r * 2 + 1, 1, '#ffffff');
    px(g, x0, y0 - r, 1, r * 2 + 1, '#ffffff');
    px(g, x0 - 1, y0 - 1, 3, 3, '#dff27a');
  } else comete(g, (q) => pos(s - q), 2 + 7 * k * k, t, FLAMMES[6]!, 0.3);
}

/** La déchirure qui court du pont à la flottaison avant que tout ne cède. */
function plaie(g: CanvasRenderingContext2D, x: number, wl: number, L: number, age: number): void {
  const haut = L * 0.15;
  for (let y = 0; y < haut * clamp01(age / 0.6); y++) {
    const w = 1 + Math.round(4 * clamp01(age / 0.8) * (1 - y / haut));
    const qx = x + dechirure(haut - y, L);
    px(g, qx - w, wl - haut + y, w * 2, 1, '#0a0608');
    px(g, qx - w / 2, wl - haut + y, w, 1, h(y + Math.floor(age * 20)) < 0.5 ? '#ffb43a' : '#d8501a');
  }
}

/** Les deux moitiés : la proue pique et disparaît, la poupe se dresse à la verticale, hésite, puis coule. */
function casse(
  g: CanvasRenderingContext2D,
  n: ReturnType<typeof navire>,
  x: number,
  wl: number,
  xb: number,
  u: number,
  t: number,
): void {
  if (u < 1.2) reflets(g, x, wl, n.L, t, 1 - u / 1.2);
  g.save();
  g.beginPath();
  g.rect(-60, -100, 4000, wl + 101);
  g.clip();
  const vacille = u < 1.3 && h(Math.floor(u * 22)) < 0.25; // les lumières s'éteignent par à-coups
  for (const cote of ['proue', 'poupe'] as const) {
    const poupe = cote === 'poupe';
    const leve = poupe ? 0.95 * lisse(u / 1.5) : 0.42 * lisse(u / 1.1);
    const coule = poupe
      ? n.L * (0.04 * lisse(u / 1.2) + 0.62 * clamp01((u - 1.35) / 1.5) ** 1.8)
      : n.L * 0.42 * clamp01(u / 2) ** 1.7;
    g.save();
    g.translate(Math.round(x + xb + (poupe ? -1 : 1) * n.L * 0.03 * freine(u)), Math.round(wl + coule));
    g.rotate(leve);
    g.drawImage(moitieNavire(n, xb, cote, vacille || u > 1.4), -xb, -n.haut);
    g.restore();
  }
  g.restore();
  // l'eau bouillonne là où il s'enfonce
  ecume(
    g,
    x + xb,
    wl + 1,
    n.L * (0.3 + 0.25 * clamp01(u)),
    t,
    2.2 * clamp01(u * 3) * clamp01((3.4 - u) / 1.2),
  );
}

/** Le coup : boule de feu sur le pont, onde de choc sur la mer, tôles et planches, puis les gerbes de la cassure. */
function choc(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  wl: number,
  age: number,
  sep: number,
  t: number,
): void {
  rayons(g, x, y, 260, t * 0.6, '#ffe9b0', 0.6 * clamp01(1 - age / 0.45), 13);
  anneauChoc(g, x, y, 8 + age * 420, 0.5, age / 0.6, '#ffffff', 7);
  anneauChoc(g, x, wl + 4, 10 + age * 260, 0.16, age / 1.2, '#8fe0ff', 5);
  volutes(g, x, y, t, {
    n: 16,
    large: 50,
    haut: 100,
    r: 17,
    clair: '#59546a',
    sombre: '#1d1a2a',
    vent: -34,
    force: clamp01((age - 0.35) * 2) * clamp01(3 - age),
  });
  explosion(g, x, y - 4, age, 40, 1.1, 12);
  explosion(g, x + 14, y + 10, age - 0.35, 24, 0.9, 31);
  explosion(g, x - 6, wl - 12, sep, 34, 1, 50);
  gravats(g, x, y, age, {
    n: 90,
    v: 230,
    g0: 260,
    c: ['#c9d2e8', '#ffd27a', '#10131c', '#c2873c', '#8f98b4'],
    sol: wl + 4,
    vie: 2,
    taille: 5,
  });
  for (const d of [-1, 1])
    gravats(g, x + d * 10, wl + 2, sep, {
      n: 90,
      v: 230,
      g0: 330,
      c: ['#ffffff', '#bfe6ff', '#6fa8d8'],
      sol: wl + 6,
      vie: 1.5,
      taille: 3,
      graine: 500 + d * 90,
    });
  // la balle, elle, rebondit, puis finit par flotter tranquillement
  const vol = age / 1.5;
  const bx = x + 118 * freine(vol);
  const by =
    vol < 1 ? y - Math.sin(vol * Math.PI) * 74 + (wl + 6 - y) * vol * vol : wl + 6 + Math.sin(t * 3) * 1.5;
  if (vol > 1)
    for (let i = 0; i < 5; i++) px(g, bx - 14 + i * 6 + Math.sin(t * 4 + i) * 2, by + 6, 5, 1, '#a8cdee');
  grosseBalle(g, bx, by, 7, vol < 1 ? t * 14 : Math.sin(t * 2) * 0.4);
}

/** Les canots, pleins de rescapés : tout le monde est sauf. */
function rescapes(g: CanvasRenderingContext2D, W: number, H: number, age: number, t: number): void {
  const k = freine((age - 1.1) / 1);
  for (const [x0, y0, gens] of [
    [-40 + 96 * k, H * 0.93, [41, 44, 47]],
    [W + 40 - 172 * k, H * 0.9, [61, 66, 68]],
  ] as const) {
    const y = Math.round(y0 + Math.sin(t * 2.4 + x0) * 1.5);
    gens.forEach((n, i) =>
      personnage(g, x0 - 16 + i * 13, y + 9, n, i === 1 ? 'pointe' : 'debout', t, x0 < W / 2 ? 1 : -1, 1.5),
    );
    for (let j = 0; j < 11; j++)
      px(
        g,
        x0 - 27 + j,
        y + j,
        56 - j * 2,
        1,
        j < 2 ? '#eef3ff' : j === 5 ? '#c9a24a' : j % 3 ? '#a4adc8' : '#7d86a4',
      );
    for (let i = 0; i < 10; i++) px(g, x0 - 32 + i * 7 + Math.sin(t * 4 + i) * 2, y + 11, 6, 1, '#a8cdee');
  }
}
