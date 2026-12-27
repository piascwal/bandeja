import { comete, FLAMMES } from './finale-balle';
import { espace } from './finale-ciel';
import { anneauChoc, explosion, gravats, rayons, volutes } from './finale-feu';
import { personnage } from './finale-foule';
import { petiteLune } from './finale-globe';
import { clamp01, encre, freine, garde, h, lisse, peint, relief, trame, tremble } from './finale-outils';
import { glacon, moitie, navire, dechirure } from './finale-navire';
import { VOYAGE_FIN_S, type FinaleSuper } from './finale-super';
import { traversee } from './finale-voyage';
import { texte } from './police';
import { disque, px } from './primitives';
import type { Vue } from './vue';

/**
 * TITANIC : la vérité sur l'iceberg. Nuit sur l'Atlantique nord : le paquebot fonce droit sur l'iceberg, la
 * vigie crie, il braque au dernier moment et le frôle sans le toucher... mais la balle tombe du ciel sur
 * le pont et le rejette contre la glace : la coque se fend et se casse en deux, la poupe se dresse, la proue
 * plonge, les deux moitiés coulent. Tout le monde a eu le temps de monter dans le canot.
 */
const T_VIRAGE = 0.85; // le paquebot braque (fin à T_VIRAGE_FIN)
const T_VIRAGE_FIN = 1.3;
const T_BALLE = 1.3; // la balle apparaît dans le ciel...
const T_COUP = 1.65; // ... et frappe le paquebot, sur le pont, au milieu
const T_CHOC = 1.85; // le coup le rejette contre l'iceberg
const T_SEP = 2.0; // la coque se casse en deux
const ICEBERG_X = 0.69; // (fraction de la largeur)

export function titanic(v: Vue, f: FinaleSuper): void {
  const { g, W, H } = v;
  const tau = f.t - VOYAGE_FIN_S;
  dessine(g, W, H, tau, f.t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  traversee(g, W, H, 1 - tau / 0.28, 1);
}

/** Où est le paquebot : échelle, flottaison et poupe (il braque, puis la balle le rejette contre l'iceberg). */
function etatNavire(W: number, H: number, L: number, tau: number): { s: number; wl: number; x0: number } {
  const braque =
    lisse((tau - T_VIRAGE) / (T_VIRAGE_FIN - T_VIRAGE)) *
    (1 - 0.85 * lisse((tau - T_COUP) / (T_CHOC - T_COUP)));
  const s = 1 + 0.08 * braque;
  return {
    s,
    wl: Math.round(H * 0.63 + H * 0.075 * braque),
    x0: W * 0.14 + W * 0.405 * Math.min(tau, T_COUP) - L * s,
  };
}

function dessine(c: CanvasRenderingContext2D, W: number, H: number, tau: number, t: number): void {
  const age = tau - T_COUP;
  const hy = Math.round(H * 0.5);
  const [dx, dy] = tremble(t, age < 0 ? 0 : 9 * (1 - clamp01(age / 0.7)));
  c.save();
  c.translate(dx, dy);
  fond(c, W, H, hy, t);
  // l'iceberg reste immobile, derrière le paquebot
  const ix = W * ICEBERG_X;
  const ib = Math.round(H * 0.585);
  glacon(c, W, H, ix, ib);
  const n = navire(W);
  const { s, wl, x0 } = etatNavire(W, H, n.L, tau);
  const xb = Math.round(0.48 * n.L);
  const contact = x0 + xb * s;
  // le point de la frappe : le pont, au milieu, tel qu'il est à l'instant du coup
  const coup = etatNavire(W, H, n.L, T_COUP);
  const cx = coup.x0 + xb * coup.s;
  const cy = coup.wl - 0.26 * n.L * coup.s;
  // au choc, la caméra bondit vers le pont
  const bond = age < 0 ? 0 : 0.12 * (1 - freine(age / 0.5));
  c.translate(cx, cy);
  c.scale(1 + bond, 1 + bond);
  c.translate(-cx, -cy);
  reflets(c, x0, wl, n.L * s, tau, t);
  sillage(c, x0, wl, tau, t);
  c.save();
  c.beginPath();
  c.rect(0, 0, W, wl + 1);
  c.clip();
  if (tau < T_SEP) {
    c.drawImage(
      n.img,
      Math.round(x0),
      Math.round(wl - n.haut * s),
      Math.round((n.L + 2) * s),
      Math.round((n.haut + n.tirant) * s),
    );
    if (tau > T_COUP + 0.05) fissure(c, contact, wl, n.haut * s, n.L * s);
  } else {
    const u = Math.max(0, (tau - T_SEP) / 1.0);
    const e = lisse(u);
    // la poupe se dresse autour de la cassure et sombre ; la proue pique du nez et sombre aussi
    for (const cote of ['poupe', 'proue'] as const) {
      const poupe = cote === 'poupe';
      const angle = poupe ? 1.0 * e + 0.2 * clamp01(u - 1) : 0.34 * e;
      const dx = (poupe ? -0.05 : 0.04) * n.L * e;
      const sombre = (poupe ? 0.5 : 0.32) * n.L * u * u + (poupe ? 0 : 0.05 * n.L * e);
      c.save();
      c.translate(contact + dx, wl + sombre);
      c.rotate(angle);
      c.scale(s, s);
      c.translate(-xb, 0);
      c.clip(moitie(n, xb, cote));
      c.drawImage(n.img, 0, -n.haut);
      c.restore();
    }
  }
  c.restore();
  fumees(c, n.L, x0, wl, s, tau, t);
  if (tau > T_SEP) bulles(c, contact, wl, tau, t);
  if (tau > 0.55 && tau < T_VIRAGE_FIN && Math.floor(t * 6) % 2 === 0)
    texte(c, '!', x0 + 0.85 * n.L * s, wl - 0.33 * n.L * s - 12, '#ffffff', 1, 'c');
  if (tau > 2.35) canot(c, W * 0.13 + (tau - 2.35) * 14, H * 0.86, t);
  if (age >= 0) choc(c, cx, cy, wl, age, t);
  balle(c, W, cx, cy, tau, t);
  // la coque racle le pied de l'iceberg : des éclats de glace
  if (tau > T_CHOC) glace(c, contact, ib, tau - T_CHOC);
  c.restore();
  if (age >= 0 && age < 0.05) {
    c.globalAlpha = 0.95;
    px(c, 0, 0, W, H, '#ffffff');
    c.globalAlpha = 1;
  }
}

const FLOTS = ['#04102a', '#08204a', '#0e3468', '#1a4e8a'].map(encre);

/** Le ciel étoilé, la lune et son halo, la mer noire qui ondule et le chemin de lune. */
function fond(c: CanvasRenderingContext2D, W: number, H: number, hy: number, t: number): void {
  espace(c, W, H, t, t * 3);
  // une brume bleue au ras de l'horizon
  for (let i = 0; i < 9; i++) {
    c.globalAlpha = 0.09;
    px(c, 0, hy - (i + 1) * 8, W, (i + 1) * 8, '#2a62b0');
  }
  const lx = W * 0.16;
  for (const [r, a] of [
    [34, 0.1],
    [25, 0.16],
    [18, 0.25],
  ] as const) {
    c.globalAlpha = a;
    disque(c, lx, H * 0.2, r, '#d8e4ff');
  }
  c.globalAlpha = 1;
  c.drawImage(petiteLune(12), Math.round(lx) - 12, Math.round(H * 0.2) - 12);
  const mer = garde(`atlantique:${W}:${H}`, () =>
    peint(W + 80, H - hy + 16, (x, y) => {
      const k = y / (H - hy);
      const l = 0.75 - k * 0.6 + (relief(x / (10 + k * 30), y / 2.4) - 0.5) * 0.9;
      return FLOTS[Math.max(0, Math.min(3, Math.floor(l * 4 + trame(x, y) * 0.8 - 0.4)))]!;
    }),
  );
  c.drawImage(mer, Math.round(-40 + Math.sin(t * 0.8) * 16), hy);
  px(c, 0, hy, W, 1, '#3f7ab8');
  for (let i = 0; i < 40; i++) {
    const y = hy + 2 + i * ((H - hy) / 40);
    const l = 3 + i * 0.45;
    c.globalAlpha = 0.25 + 0.6 * h(i + Math.floor(t * 6));
    px(c, lx - l + (h(i + 5 + Math.floor(t * 5)) - 0.5) * 9, y, l * 1.6, 1, '#fff2c8');
  }
  // les crêtes qui accrochent la lumière
  for (let i = 0; i < 46; i++) {
    const vie = (t * 0.6 + h(i + 30)) % 1;
    c.globalAlpha = Math.sin(vie * Math.PI) * 0.7;
    px(c, (h(i) * W + t * 9) % W, hy + 6 + h(i + 60) * (H - hy), 5 + h(i + 3) * 12, 1, '#6fa8dc');
  }
  c.globalAlpha = 1;
}

/** Les lumières du bord qui dansent sur l'eau, sous la coque ; elles s'éteignent quand il casse. */
function reflets(
  c: CanvasRenderingContext2D,
  x0: number,
  wl: number,
  L: number,
  tau: number,
  t: number,
): void {
  if (tau > T_SEP + 0.3 && Math.floor(t * 20) % 3) return;
  for (let i = 0; i < 44; i++) {
    const x = x0 + L * (0.05 + 0.88 * h(i + 510));
    if (tau > T_SEP + 0.5) return;
    c.globalAlpha = 0.25 + 0.5 * h(i + Math.floor(t * 8));
    px(c, x, wl + 3 + h(i + 540) * 22, 2 + h(i + 550) * 5, 1, i % 3 ? '#ffc86a' : '#fff2c8');
  }
  c.globalAlpha = 1;
}

/** Le canot de sauvetage : trois rescapés qui font signe. */
function canot(c: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  const yy = Math.round(y + Math.sin(t * 4) * 1.5);
  for (const [n, dx, a] of [
    [41, -14, 'bras'],
    [44, -2, 'photo'],
    [47, 9, 'bras'],
  ] as const)
    personnage(c, x + dx, yy + 5, n, a, t, 1, 1.5);
  for (let i = 0; i < 9; i++)
    px(c, x - 23 + i * 0.9, yy + i, 48 - i * 1.8, 1, i < 2 ? '#fffaf0' : i === 4 ? '#c8342a' : '#cdbfa4');
  for (let i = 0; i < 8; i++) px(c, x - 28 + i * 8 + Math.sin(t * 5 + i) * 2, yy + 9, 6, 1, '#bfe0ff');
}

/** L'écume derrière la poupe. */
function sillage(c: CanvasRenderingContext2D, x0: number, wl: number, tau: number, t: number): void {
  const k = 1 - clamp01((tau - T_CHOC) / 0.5);
  for (let i = 0; i < 26; i++) {
    c.globalAlpha = (0.2 + 0.5 * (1 - i / 26)) * k;
    px(c, x0 + 4 - i * 4 - h(i + Math.floor(t * 8)) * 3, wl - 1 + (i % 3), 4, 2, '#dff2ff');
  }
  c.globalAlpha = 1;
}

/** La fumée des quatre cheminées, qui file vers l'arrière puis s'éteint à la cassure. */
function fumees(
  c: CanvasRenderingContext2D,
  L: number,
  x0: number,
  wl: number,
  s: number,
  tau: number,
  t: number,
): void {
  const vie = 1 - clamp01((tau - T_SEP) / 0.5);
  if (vie <= 0) return;
  for (const f of [0.3, 0.42, 0.54, 0.66])
    for (let i = 0; i < 6; i++) {
      const a = (t * 0.9 + i / 6 + f) % 1;
      c.globalAlpha = 0.85 * (1 - a) * vie;
      const r = Math.round(1.5 + a * 6);
      const x = x0 + f * L * s - a * 0.17 * L * s;
      const y = wl - 0.42 * L * s - a * 20;
      disque(c, x, y, r, '#56607c');
      disque(c, x - 1, y - 1, Math.max(1, r - 2), '#8a94b0');
    }
  c.globalAlpha = 1;
}

/** La balle : tombe du ciel sur le pont du paquebot, puis repart en rebondissant. */
function balle(c: CanvasRenderingContext2D, W: number, x0: number, y0: number, tau: number, t: number): void {
  if (tau < T_BALLE - 0.05 || tau > T_COUP + 0.75) return;
  const pos = (u: number): [number, number] => {
    if (u <= T_COUP) {
      const q = Math.max(-0.3, (u - T_BALLE) / (T_COUP - T_BALLE));
      return [W * 0.3 + (x0 - W * 0.3) * q, -12 + (y0 + 12) * q * Math.abs(q) ** 0.5];
    }
    const a = u - T_COUP;
    return [x0 + a * 260, y0 - a * 260 + a * a * 200];
  };
  comete(c, (q) => pos(tau > T_COUP ? Math.max(T_COUP, tau - q) : tau - q), 7, t, FLAMMES[6]!, 0.2);
}

/** La fente noire qui court dans la coque avant qu'elle ne cède. */
function fissure(c: CanvasRenderingContext2D, x: number, wl: number, haut: number, L: number): void {
  c.strokeStyle = '#000000';
  c.lineWidth = 2;
  c.beginPath();
  for (let y = -haut; y <= 2; y += 3) {
    const px0 = x + dechirure(y, L);
    if (y === -haut) c.moveTo(px0, wl + y);
    else c.lineTo(px0, wl + y);
  }
  c.stroke();
}

/** Le coup sur le pont : boule de feu, ondes de choc, planches et tôles qui retombent à l'eau, deux gerbes d'écume. */
function choc(c: CanvasRenderingContext2D, x: number, y: number, wl: number, age: number, t: number): void {
  rayons(c, x, y, 230, t, '#dff2ff', 0.55 * clamp01(1 - age / 0.35), 13);
  anneauChoc(c, x, y, 8 + age * 460, 0.45, age / 0.55, '#ffffff', 7);
  anneauChoc(c, x, wl + 3, 8 + age * 330, 0.18, age / 0.9, '#8fe0ff', 5);
  volutes(c, x, y, t, {
    n: 12,
    large: 46,
    haut: 70,
    r: 15,
    clair: '#6a6478',
    sombre: '#2a2838',
    vent: -26,
    force: clamp01((age - 0.15) * 3) * clamp01(1.9 - age * 1.1),
  });
  explosion(c, x, y, age, 34, 0.7, 12);
  explosion(c, x, wl - 6, age - (T_SEP - T_COUP), 26, 0.6, 50);
  gravats(c, x, y, age, {
    n: 70,
    v: 240,
    g0: 330,
    c: ['#efe8d8', '#ffd27a', '#10131c', '#d9a441'],
    sol: wl + 4,
    vie: 1.5,
    taille: 5,
  });
  // l'eau jaillit de part et d'autre quand la coque cède
  const eau = age - (T_SEP - T_COUP);
  for (const d of [-1, 1])
    gravats(c, x + d * 12, wl + 2, eau, {
      n: 46,
      v: 200,
      g0: 380,
      c: ['#ffffff', '#bfe6ff', '#6fb4e8'],
      sol: wl + 6,
      vie: 1.1,
      taille: 4,
      graine: 500 + d * 60,
    });
}

/** Les éclats de glace arrachés au pied de l'iceberg quand la coque le racle. */
function glace(c: CanvasRenderingContext2D, x: number, y: number, age: number): void {
  for (let i = 0; i < 30; i++) {
    const vx = (h(i + 900) - 0.5) * 120;
    const vy = -(30 + h(i + 910) * 110);
    const py0 = y - 6 + vy * age + 220 * age * age;
    if (py0 > y + 6) continue;
    c.globalAlpha = 1 - clamp01(age / 1);
    px(c, x + vx * age, py0, 2, 2, i % 2 ? '#ffffff' : '#bfe6ff');
  }
  c.globalAlpha = 1;
}

/** Les bulles qui remontent de la coque éventrée. */
function bulles(c: CanvasRenderingContext2D, x: number, wl: number, tau: number, t: number): void {
  c.strokeStyle = '#bfe6ff';
  c.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = (t * 0.7 + h(i + 800)) % 1;
    c.globalAlpha = 0.7 * (1 - a) * clamp01((tau - T_CHOC) / 0.2);
    c.beginPath();
    c.arc(x + (h(i + 810) - 0.5) * 70, wl + 3 - a * 14, 1 + h(i + 820) * 2, 0, Math.PI * 2);
    c.stroke();
  }
  c.globalAlpha = 1;
}
