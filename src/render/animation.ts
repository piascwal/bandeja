import { HAUT_SMASH } from '@core/constants';
import { DUREE_PLONGEON } from '@core/plongeon';
import type { Joueur, Partie } from '@core/types';
import type { VueJoueurs } from './regard';
import type { Pose } from './sprites';

/**
 * L'animation des joueurs. Les dessins sont des poses fixes : ce module les fait vivre en les enchaînant
 * (armé, impact, fin de geste) et en les déformant un peu (écrasement, étirement, inclinaison, bonds).
 * Tout est calculé d'après l'état de la partie : le ralenti et les invités en réseau voient le même geste.
 */
export interface Allure {
  pose: Pose;
  /** décalage à l'écran (px du décor), y vers le haut */
  dx: number;
  haut: number;
  /** étirement autour des pieds */
  ex: number;
  ey: number;
  /** inclinaison (rad), positive vers l'avant du joueur */
  angle: number;
  /** le corps tourne autour de son milieu, pas de ses pieds (plongeon) */
  couche: boolean;
}

const DEBOUT: Omit<Allure, 'pose'> = { dx: 0, haut: 0, ex: 1, ey: 1, angle: 0, couche: false };

/** Part du geste (0 → 1) où la raquette traverse la balle. */
const IMPACT = 0.4;
/** Les images de la course, dans l'ordre de la foulée, et la distance (m) que chacune dure. */
const FOULEE: readonly Pose[] = ['course', 'course2', 'course3', 'course2'];
const PAS_FOULEE = 0.55;
const ELAN = 0.16;
const BOND_JOIE = 7;
/** Le joueur qui va jouer la balle arme son geste quand elle est à cette distance (m). */
export const APPROCHE_COUP = 2.6;
const RELEVE = 0.2;

const doux = (k: number): number => k * k * (3 - 2 * k);
const borne = (k: number): number => Math.min(1, Math.max(0, k));

/**
 * Coup droit ou revers, d'après le dessin : le bras de la raquette est du côté de la caméra, et il y reste quand le
 * dessin est retourné. Une balle entre le joueur et la caméra se joue donc en coup droit, qu'il regarde à gauche ou
 * à droite.
 */
export const coteCoup = (jeu: Partie, s: Joueur): 'droit' | 'revers' =>
  jeu.balle.y >= s.y ? 'droit' : 'revers';

/** Le geste : la pose d'armé bascule vers l'avant, puis le corps se détend. */
function frappe(s: Joueur, vj: VueJoueurs): Allure {
  const k = 1 - s.swing;
  const aerien = s.poseCoup !== 'attente';
  if (k < IMPACT) {
    const p = k / IMPACT;
    const pose = aerien ? (s.poseCoup as Pose) : vj.etat(s).cote;
    return {
      ...DEBOUT,
      pose,
      dx: 2.5 * p,
      ex: 1 + 0.08 * p,
      ey: 1 - 0.04 * p,
      angle: -0.08 + (aerien ? 0.42 : 0.3) * p,
    };
  }
  const p = doux((k - IMPACT) / (1 - IMPACT));
  // après un coup d'en haut, on retombe bas sur ses appuis
  const tasse = aerien ? 0.16 : 0.07;
  return {
    ...DEBOUT,
    pose: 'attente',
    dx: 2.5 * (1 - p),
    ex: 1 + tasse * (1 - p),
    ey: 1 - tasse * (1 - p),
    angle: 0.2 * (1 - p),
  };
}

/** Le plongeon : l'élan à l'horizontale, la glissade, puis il se relève. */
function plonge(s: Joueur): Allure {
  const fait = DUREE_PLONGEON - s.plonge;
  if (s.plonge < RELEVE) {
    const p = doux(1 - s.plonge / RELEVE);
    return { ...DEBOUT, pose: 'attente', angle: 0.7 * (1 - p), ey: 0.72 + 0.28 * p, ex: 1.12 - 0.12 * p };
  }
  const p = borne(fait / ELAN);
  return {
    ...DEBOUT,
    pose: 'smash2',
    angle: 0.5 + 0.95 * doux(p),
    haut: 9 * Math.sin(Math.PI * Math.min(1, p)),
    ex: 1,
    ey: 1 + 0.08 * (1 - p),
    couche: true,
  };
}

/** Les bonds de joie d'un gagnant (px du décor) : les partenaires ne sautent pas ensemble. */
export const sautDeJoie = (jeu: Partie, s: Joueur): number =>
  BOND_JOIE * Math.abs(Math.sin(jeu.temps * 7 + s.poste * 1.1));

/** Après le point : les gagnants sautent de joie, les perdants baissent la tête. */
function apresPoint(jeu: Partie, s: Joueur): Allure | null {
  if ((jeu.phase !== 'point' && jeu.phase !== 'fin') || jeu.rejoue) return null;
  if (Math.hypot(s.vx, s.vy) > 1.2) return null;
  if (s.eq !== jeu.gagnant) return { ...DEBOUT, pose: 'attente', ey: 0.95, ex: 1.02, angle: 0.12 };
  const bond = sautDeJoie(jeu, s) / BOND_JOIE;
  return {
    ...DEBOUT,
    pose: bond > 0.35 ? 'smash2' : 'smash1',
    haut: BOND_JOIE * bond,
    ey: 0.92 + 0.12 * bond,
    ex: 1.05 - 0.07 * bond,
  };
}

/** L'adversaire frappe : celui qui attend fait le petit saut d'allègement avant de partir. */
export function allegement(jeu: Partie, s: Joueur): number {
  if (jeu.phase !== 'jeu' || Math.hypot(s.vx, s.vy) > 2.5) return 0;
  const frappeur = jeu.joueurs.find((o) => o.eq !== s.eq && o.swing > 0.35);
  return frappeur ? 2.2 * Math.sin((Math.PI * (1 - frappeur.swing)) / 0.65) : 0;
}

/** L'allure du joueur à cet instant : la pose et sa déformation. */
export function allureJoueur(jeu: Partie, s: Joueur, vj: VueJoueurs): Allure {
  if (s.plonge > 0) return plonge(s);
  if (s.swing > 0) return frappe(s, vj);
  const fete = apresPoint(jeu, s);
  if (fete) return fete;
  const b = jeu.balle;
  if (jeu.phase === 'service' && jeu.serveur === s && jeu.jauge) return { ...DEBOUT, pose: 'droit' };
  const dist = Math.hypot(b.x - s.x, b.y - s.y);
  const plan = jeu.plan[s.eq];
  const prepare =
    jeu.phase === 'jeu' && b.camp === s.eq && (s.intent || (plan && plan.s === s && dist < APPROCHE_COUP));
  if (prepare) {
    // plus le coup est chargé, plus il se ramasse vers l'arrière, prêt à se détendre
    const c = s.intent ? s.charge : 0;
    const cote = coteCoup(jeu, s);
    vj.etat(s).cote = cote;
    return {
      ...DEBOUT,
      pose: b.z > HAUT_SMASH && dist < 3 ? 'smash1' : cote,
      dx: -1.5 * c,
      ey: 1 - 0.07 * c,
      ex: 1 + 0.05 * c,
      angle: -0.1 * c,
    };
  }
  const v = Math.hypot(s.vx, s.vy);
  if (vj.court(s)) {
    // la foulée : quatre images qui se suivent au rythme des pas ; le buste penche dans le sens de la course
    const phase = s.pas / PAS_FOULEE;
    const avant = vj.versAvant(s) * Math.min(1, v / 5);
    return {
      ...DEBOUT,
      pose: FOULEE[Math.floor(phase) % FOULEE.length]!,
      haut: 1.6 * Math.abs(Math.sin((phase * Math.PI) / 2)),
      angle: 0.13 * avant,
    };
  }
  const pasPetits = v > 0.6 ? Math.abs(Math.sin(s.pas * 5)) : 0;
  const souffle = Math.sin(jeu.temps * 3.2 + s.id * 1.7);
  return {
    ...DEBOUT,
    pose: 'attente',
    haut: Math.max(pasPetits, allegement(jeu, s)),
    ey: 1 + 0.014 * souffle,
    ex: 1 - 0.008 * souffle,
  };
}
