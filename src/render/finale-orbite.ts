import { comete, FLAMMES } from './finale-balle';
import { espace } from './finale-ciel';
import { anneauChoc, explosion, gravats, rayons, traitsRadiaux } from './finale-feu';
import { astronaute, panneau, satellite } from './finale-figurants';
import { globe, petiteLune } from './finale-globe';
import { clamp01, freine, lisse, tremble } from './finale-outils';
import { ASCENSION_FIN_S, type FinaleSuper } from './finale-super';
import { px } from './primitives';
import { texte } from './police';
import type { Vue } from './vue';

/**
 * L'ORBITE : la balle fait deux tours de la Terre à toute vitesse, puis un petit ralenti et la caméra se
 * rapprochent d'un satellite qu'un astronaute est en train de réparer. Il a le temps de la voir venir.
 */
const TOURS_FIN = 1.0; // les deux tours (temps depuis le début du plan)
const CHOC = 1.35; // fin du petit ralenti : le choc
const A_SAT = Math.PI * 0.22; // le satellite, devant la Terre, en bas à droite
const A_DEPART = -Math.PI / 2;
const APPROCHE = 0.62; // ce qu'il reste à parcourir pendant le ralenti (rad)
const PARCOURS = A_SAT - APPROCHE - A_DEPART + 4 * Math.PI;
const PLASMA = ['#ffffff', '#fff2b0', '#ffc83a', '#ff6a3a', '#d83a6a', '#5a2a7a', '#241c48'];

/** L'angle de la balle sur l'orbite au temps tau du plan : elle accélère, fait deux tours, puis arrive au ralenti. */
function angle(tau: number): number {
  if (tau < TOURS_FIN) {
    const k = Math.max(0, tau) / TOURS_FIN;
    return A_DEPART + PARCOURS * k * k * (2 - k);
  }
  return A_SAT - APPROCHE * (1 - clamp01((tau - TOURS_FIN) / (CHOC - TOURS_FIN)));
}

export function orbite(v: Vue, f: FinaleSuper): void {
  const { g, W, H } = v;
  const tau = f.t - ASCENSION_FIN_S;
  const age = tau - CHOC;
  espace(g, W, H, f.t, tau * 24);
  const cx = W * 0.46;
  const cy = H * 0.52;
  const R = Math.round(H * 0.3);
  const pos = (tt: number): [number, number, boolean] => {
    const a = angle(tt);
    const r = 0.5 + 0.5 * lisse(tt / 0.3);
    return [
      cx + Math.cos(a) * R * 1.95 * r,
      cy + (Math.sin(a) * 0.6 - Math.cos(a) * 0.16) * R * r,
      Math.sin(a) >= 0,
    ];
  };
  const [sx, sy] = pos(CHOC);
  // la caméra plonge vers le satellite pendant le ralenti, puis recule d'un coup avec l'explosion
  const zoom = 1 + 1.1 * lisse((tau - TOURS_FIN + 0.05) / 0.32) * (1 - 0.75 * freine(age / 0.4));
  const k = (zoom - 1) / 1.1;
  const [dx, dy] = tremble(f.t, age < 0 ? 0 : 10 * (1 - clamp01(age / 0.6)));
  g.translate(sx + (W * 0.5 - sx) * k + dx, sy + (H * 0.52 - sy) * k + dy);
  g.scale(zoom, zoom);
  g.translate(-sx, -sy);
  g.drawImage(petiteLune(9), Math.round(W * 0.84), Math.round(H * 0.14));
  const ralenti = tau >= TOURS_FIN;
  const pas = ralenti ? 1 : 0.75;
  const [, , devant] = pos(tau);
  const balle = () =>
    comete(
      g,
      (q) => [pos(tau - q * pas)[0], pos(tau - q * pas)[1]],
      5,
      f.t,
      FLAMMES[3]!,
      ralenti ? 0.3 : 0.16,
    );
  // l'orbite laisse une trace lumineuse, cachée par la Terre quand elle passe derrière
  const trace = (avant: boolean) => {
    for (let i = 70; i >= 0; i--) {
      const q = tau - i * 0.007;
      if (q < 0 || age > 0.3) continue;
      const [x, y, d] = pos(q);
      if (d !== avant) continue;
      g.globalAlpha = 0.65 * (1 - i / 70);
      px(g, x - 1, y - 1, i < 30 ? 3 : 2, i < 30 ? 3 : 2, i < 14 ? '#ffffff' : '#7fb0ff');
    }
    g.globalAlpha = 1;
  };
  trace(false);
  if (age < 0 && !devant) balle();
  globe(R, 20, [-0.8, 0.45, 0.65]).dessine(g, cx, cy, 20 - f.t * 46, f.t * 12);
  // l'explosion éclaire la Terre
  if (age >= 0 && age < 0.5) {
    g.globalAlpha = 0.45 * (1 - age / 0.5);
    g.fillStyle = '#ff9a5a';
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }
  trace(true);
  if (age < 0) {
    chantier(g, sx, sy, tau, f.t);
    if (devant) balle();
  } else boum(g, W, H, sx, sy, age, f.t);
  if (ralenti && age < 0) {
    // repasse en coordonnées d'écran : les traits de vitesse au bord de l'image
    g.setTransform(1, 0, 0, 1, 0, 0);
    traitsRadiaux(g, W, H, W / 2, H / 2, f.t, lisse((tau - TOURS_FIN) / 0.2), '#bfd4ff');
  }
}

/** Le satellite et l'astronaute qui le répare : il se retourne, voit la balle et lève les bras. */
function chantier(g: CanvasRenderingContext2D, x: number, y: number, tau: number, t: number): void {
  const im = satellite();
  const flotte = Math.round(Math.sin(t * 3) * 1.5);
  g.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2) + flotte);
  if (Math.floor(t * 7) % 2) px(g, x + 1, y - 9 + flotte, 2, 2, '#ff4a4a');
  const peur = tau > TOURS_FIN + 0.08;
  const ax = x - 4;
  const ay = y - 18 + flotte - (peur ? Math.abs(Math.sin(t * 20)) * 2 : 0);
  astronaute(g, ax, ay, { affole: peur });
  if (peur && Math.floor(t * 10) % 3) texte(g, '!', ax, ay - 17, '#ff5a5a', 1, 'c');
}

function boum(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  x: number,
  y: number,
  age: number,
  t: number,
): void {
  rayons(g, x, y, 260, t * 2, '#fff2c8', 0.55 * clamp01(1 - age / 0.4), 14);
  anneauChoc(g, x, y, age * 520, 0.42, age / 0.55, '#ffffff', 7);
  anneauChoc(g, x, y, age * 340, 0.42, age / 0.7, '#7fd0ff', 6);
  anneauChoc(g, x, y, age * 210, 0.42, age / 0.85, '#ff6ab0', 5);
  explosion(g, x, y, age, 46, 0.7, 21, PLASMA);
  explosion(g, x + 34, y - 16, age - 0.14, 24, 0.55, 40, PLASMA);
  explosion(g, x - 38, y + 10, age - 0.22, 26, 0.55, 60, PLASMA);
  gravats(g, x, y, age, { n: 90, v: 260, g0: 0, c: ['#ffffff', '#c4cce0', '#ffc83a', '#7fa4ff'], vie: 0.95 });
  // les panneaux solaires tournoient vers nous
  const im = panneau();
  for (const d of [-1, 1]) {
    g.save();
    g.translate(Math.round(x + d * age * 170), Math.round(y - age * 70 + age * age * 60));
    g.rotate(age * 9 * d);
    const e = 1 + age * 1.6;
    g.drawImage(im, (-im.width / 2) * e, (-im.height / 2) * e, im.width * e, im.height * e);
    g.restore();
  }
  // l'astronaute s'en va en tournoyant, sain et sauf
  astronaute(g, x - 4 - age * 95, y - 18 - age * 85, { affole: true, angle: -age * 7, e: 1 + age * 1.3 });
  if (age < 0.6)
    comete(g, (q) => [x + (age - q) * 330, y - (age - q) * 90], 5 + age * 8, t, FLAMMES[3]!, 0.12);
  if (age < 0.06) {
    g.globalAlpha = 0.95;
    px(g, -W, -H, W * 3, H * 3, '#ffffff');
    g.globalAlpha = 1;
  }
}
