import { G, HAUT_SMASH, LARG, LONG, MIL, PORTEE } from './constants';
import { fond } from './terrain';
import type { Joueur, Partie } from './types';

/**
 * Le plongeon : la balle va rebondir une deuxième fois, elle est hors de portée de raquette, mais l'humain a
 * appuyé. Au lieu de la regarder mourir, il se jette dessus et la remet en jeu d'un lob de fortune. Le prix :
 * il reste au sol un instant, et son partenaire couvre seul la piste.
 */

/** Portée totale (m) d'un joueur qui plonge. */
export const PORTEE_PLONGEON = 2.7;
/** Temps passé au sol, élan compris (s). */
export const DUREE_PLONGEON = 0.8;
/** On ne plonge qu'au dernier moment : la balle touche le sol dans moins de ce temps (s). */
const DERNIER_MOMENT = 0.3;
/** Vitesse de l'élan (m/s) : il arrive sur la balle avant son deuxième rebond. */
const VITESSE_ELAN = 15;
/** Une fois la balle touchée (ou manquée), il glisse et s'arrête (freinage, 1/s). */
const FREIN_GLISSADE = 7;
/** Durée de l'élan (s) : au-delà, il glisse. */
const DUREE_ELAN = 0.16;
const ECART_FILET = 0.8;

/** Temps (réel) avant que la balle touche le sol. */
function tempsAvantSol(jeu: Partie): number {
  const b = jeu.balle;
  return (b.vz + Math.sqrt(b.vz * b.vz + 2 * G * Math.max(0, b.z))) / G / Math.max(1, b.accel);
}

/** La balle est-elle perdue pour un joueur debout, mais encore sauvable en plongeant ? */
export function peutPlonger(jeu: Partie, s: Joueur): boolean {
  const b = jeu.balle;
  if (jeu.phase !== 'jeu' || jeu.parade || jeu.approche || s.plonge > 0 || s.cd > 0) return false;
  if (b.camp !== s.eq || b.sol !== 1 || b.dehors || b.roule || b.super > 0 || b.ace) return false;
  if (b.x < MIL !== (s.eq === 0) || b.vz > 0 || b.z > HAUT_SMASH) return false;
  const reste = tempsAvantSol(jeu);
  if (reste > DERNIER_MOMENT) return false;
  const d = Math.hypot(b.x - s.x, b.y - s.y);
  if (d <= PORTEE || d > PORTEE_PLONGEON) return false;
  // elle vient toute seule à portée avant de rebondir : inutile de se jeter
  const t = reste * Math.max(1, b.accel);
  return Math.hypot(b.x + b.vx * t - s.x, b.y + b.vy * t - s.y) > PORTEE;
}

/** Le joueur se jette vers la balle. */
export function lancePlongeon(jeu: Partie, s: Joueur): void {
  const b = jeu.balle;
  const d = Math.max(1e-6, Math.hypot(b.x - s.x, b.y - s.y));
  s.plonge = DUREE_PLONGEON;
  s.vx = ((b.x - s.x) / d) * VITESSE_ELAN;
  s.vy = ((b.y - s.y) / d) * VITESSE_ELAN;
  s.charge = 0;
  jeu.evenements.push({ type: 'plongeon', x: s.x, y: s.y });
}

/** Un pas d'un joueur à terre : l'élan, puis la glissade ; aucune commande ne le dirige. */
export function avancePlongeon(s: Joueur, dt: number): void {
  s.plonge = Math.max(0, s.plonge - dt);
  if (s.plonge < DUREE_PLONGEON - DUREE_ELAN || s.swing > 0) {
    const f = Math.exp(-FREIN_GLISSADE * dt);
    s.vx *= f;
    s.vy *= f;
  }
  const mur = fond(s.eq);
  s.x += s.vx * dt;
  s.y = Math.min(LARG - 0.25, Math.max(0.25, s.y + s.vy * dt));
  // jamais au travers du filet ni de sa vitre
  const [a, z] = mur === 0 ? [0.25, MIL - ECART_FILET] : [MIL + ECART_FILET, LONG - 0.25];
  s.x = Math.min(z, Math.max(a, s.x));
}
