import { LIB_PTS } from '@core/constants';
import type { Equipe, Partie } from '@core/types';
import { zonePause } from '@input/disposition';
import { sprite } from './balle-dessin';
import { BASCULE, ECLAT, type MemoireHud } from './hud-memoire';
import { C, EQUIPES } from './palette';
import { texte } from './police';
import { px } from './primitives';
import type { Vue } from './vue';

/** Largeur d'une plaque d'équipe et d'une case de points (px). */
const PLAQUE = 74;
const CASE = 28;
const HAUT = 20;
const Y = 3;
/** La jauge du super coup, sous chaque plaque. */
const JAUGE = { y: Y + HAUT + 2, h: 5, cases: 10 } as const;

/** Un rectangle aux coins coupés d'un pixel. */
export function plaque(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
): void {
  px(g, x + 1, y, w - 2, h, c);
  px(g, x, y + 1, w, h - 2, c);
}

/** Tableau des scores, avec la même disposition que la piste, la même pour tous : équipe 0 à droite, équipe 1 à gauche. */
export function dessineTableau(v: Vue, jeu: Partie, m: MemoireHud, boutonPause: boolean): void {
  const { g, W } = v;
  const cx = Math.round(W / 2);
  // un voile sur la tribune : le tableau se détache de la foule
  for (let k = 0; k < 5; k++) {
    g.fillStyle = `rgba(7,9,20,${0.5 - k * 0.1})`;
    g.fillRect(0, k * 7, W, 7);
  }
  const l = PLAQUE + CASE;
  plaque(g, cx - l - 2, Y - 2, 2 * l + 4, HAUT + 4, C.contour);
  for (const eq of [1, 0] as const) cote(v, jeu, m, eq, cx);
  px(g, cx, Y, 1, HAUT, C.contour);
  if (boutonPause) {
    const zp = zonePause(W);
    plaque(g, zp.x - 1, zp.y - 1, zp.w + 2, zp.h + 2, C.contour);
    plaque(g, zp.x, zp.y, zp.w, zp.h, '#2a3472');
    px(g, zp.x + 1, zp.y, zp.w - 2, 1, '#5468c8');
    px(g, zp.x + 5, zp.y + 4, 2, 7, C.blanc);
    px(g, zp.x + 10, zp.y + 4, 2, 7, C.blanc);
  }
}

function nomEquipe(jeu: Partie, eq: Equipe): string {
  if (jeu.mode !== 'match') return eq === 0 ? 'BLEUS' : 'ROUGES';
  if (eq === jeu.humain?.eq) return 'VOUS';
  return jeu.humains.some((h) => h.eq === eq) ? 'ADV' : 'CPU';
}

/** Une moitié du tableau : la plaque de l'équipe (nom, jeux gagnés, service) et ses points, côté centre. */
function cote(v: Vue, jeu: Partie, m: MemoireHud, eq: Equipe, cx: number): void {
  const { g } = v;
  const sens = eq === 0 ? 1 : -1; // vers l'extérieur
  const E = EQUIPES[eq];
  const c = m.cotes[eq];
  const xp = eq === 0 ? cx + CASE : cx - CASE - PLAQUE;
  px(g, xp, Y, PLAQUE, HAUT, '#171d40');
  px(g, xp, Y, PLAQUE, 1, '#38447f');
  // le liseré de l'équipe, en biseau, sur le bord extérieur
  const bord = eq === 0 ? xp + PLAQUE : xp;
  for (let k = 0; k < HAUT; k++) {
    const e = 4 + Math.floor((HAUT - k) / 4);
    px(g, eq === 0 ? bord - e : bord, Y + k, e, 1, k > HAUT / 2 ? E.fonce : E.maillot);
  }
  const xt = eq === 0 ? xp + PLAQUE - 12 : xp + 12;
  texte(g, nomEquipe(jeu, eq), xt, Y + 3, E.clair, 1, eq === 0 ? 'd' : 'g');
  // les jeux : une case par jeu à gagner, remplie quand il l'est
  for (let i = 0; i < jeu.jeuxCible; i++) {
    const x = xt - (eq === 0 ? 5 : 0) - sens * i * 7;
    const gagne = i < jeu.jeux[eq];
    const neuf = gagne && i === jeu.jeux[eq] - 1 && c.ageJeu < 1.2 && Math.floor(c.ageJeu * 10) % 2 === 0;
    px(g, x, Y + 13, 5, 4, C.contour);
    px(
      g,
      x + (gagne ? 0 : 1),
      Y + 13 + (gagne ? 0 : 1),
      gagne ? 5 : 3,
      gagne ? 4 : 2,
      neuf ? C.blanc : gagne ? C.or : '#2a3160',
    );
  }
  if (jeu.serveur.eq === eq) {
    const saut = jeu.phase === 'service' ? Math.abs(Math.sin(jeu.temps * 6)) * 3 : 0;
    sprite(g, eq === 0 ? xp + 7 : xp + PLAQUE - 8, Math.round(Y + 11 - saut), jeu.temps * 5);
  }
  points(g, jeu, c, eq, eq === 0 ? cx : cx - CASE);
  jaugeSuper(g, xp, eq, c.jauge, c.ageJauge, jeu.temps);
}

/** Les points, en grand : le nouveau chiffre pousse l'ancien vers le haut, dans un éclair de la couleur de l'équipe. */
function points(
  g: CanvasRenderingContext2D,
  jeu: Partie,
  c: { avant: number; points: number; age: number },
  eq: Equipe,
  x: number,
): void {
  const E = EQUIPES[eq];
  // 40-40 : point en or
  const or = jeu.pts[0] === 3 && jeu.pts[1] === 3;
  const eclat = c.age < BASCULE;
  px(g, x, Y, CASE, HAUT, eclat ? E.maillot : or ? '#5a3c08' : '#05060f');
  g.save();
  g.beginPath();
  g.rect(x, Y, CASE, HAUT);
  g.clip();
  const k = Math.min(1, c.age / BASCULE);
  const monte = Math.round((1 - (1 - k) * (1 - k)) * HAUT);
  const milieu = x + CASE / 2;
  const lib = or ? 'OR' : LIB_PTS[c.points]!;
  const col = or && Math.floor(jeu.temps * 6) % 2 ? C.blanc : C.or;
  if (eclat) {
    texte(g, LIB_PTS[c.avant]!, milieu, Y + 3 - monte, C.blanc, 2, 'c');
    texte(g, lib, milieu, Y + 3 + HAUT - monte, C.blanc, 2, 'c');
  } else texte(g, lib, milieu, Y + 3, col, 2, 'c');
  g.restore();
}

/** Une étoile de 7 px : le super coup. */
function etoile(g: CanvasRenderingContext2D, x: number, y: number, c: string): void {
  px(g, x, y - 3, 1, 7, c);
  px(g, x - 3, y - 1, 7, 1, c);
  px(g, x - 1, y - 1, 3, 3, c);
  px(g, x - 2, y + 2, 1, 1, c);
  px(g, x + 2, y + 2, 1, 1, c);
}

/** La jauge du super coup : dix cases qui s'allument de l'extérieur vers le centre ; pleine, elle s'embrase. */
function jaugeSuper(
  g: CanvasRenderingContext2D,
  xp: number,
  eq: Equipe,
  k: number,
  ageGain: number,
  t: number,
): void {
  const { y, h, cases } = JAUGE;
  const pleine = k >= 0.999;
  const pouls = 0.5 + 0.5 * Math.sin(t * 14);
  const w = PLAQUE + CASE;
  const x = eq === 0 ? xp - CASE : xp;
  if (pleine) {
    g.globalAlpha = 0.35 + 0.4 * pouls;
    px(g, x - 2, y - 2, w + 4, h + 4, C.or);
    g.globalAlpha = 1;
  }
  px(g, x - 1, y - 1, w + 2, h + 2, C.contour);
  const debut = 11; // la place de l'étoile
  const pas = (w - debut) / cases;
  for (let i = 0; i < cases; i++) {
    const ox = debut + i * pas;
    const cw = Math.round(ox + pas) - Math.round(ox) - 1;
    const cxx = eq === 0 ? x + w - Math.round(ox) - cw : x + Math.round(ox);
    const plein = Math.min(1, Math.max(0, k * cases - i));
    px(g, cxx, y, cw, h, '#1a2148');
    if (plein <= 0) continue;
    const vague = pleine && (Math.floor(t * 18) + i) % 5 === 0;
    const gain = ageGain < ECLAT && i >= Math.floor(k * cases) - 1;
    const c = vague || gain ? C.blanc : pleine ? C.or : i >= 7 ? '#ffb02e' : '#2fd0c6';
    const pw = Math.max(1, Math.round(cw * plein));
    px(g, eq === 0 ? cxx + cw - pw : cxx, y, pw, h, c);
    px(g, eq === 0 ? cxx + cw - pw : cxx, y + h - 1, pw, 1, 'rgba(7,9,20,0.35)');
  }
  const ex = eq === 0 ? x + w - 5 : x + 5;
  etoile(g, ex, y + 2, C.contour);
  etoile(g, ex, y + 1, pleine ? (pouls > 0.5 ? C.blanc : C.or) : k >= 0.7 ? C.or : '#6f7aa6');
}
