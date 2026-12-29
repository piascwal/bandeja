import { G } from '@core/constants';
import type { Joueur, Partie } from '@core/types';
import type { FicheAnims, NomAnim, NomVariante } from './planches';

/**
 * Les manières de jouer un même coup, d'après la balle et la course : en sautant (balle haute), en fente (balle loin
 * du corps), accroupi (balle basse) ou en courant. Rangées par priorité : on prend la première que la planche du
 * personnage sait dessiner, sinon le coup normal.
 */
const ORDRE = ['saute', 'fente', 'bas', 'course'] as const;
export type Maniere = (typeof ORDRE)[number];

const VARIANTES: Record<Maniere, Partial<Record<NomAnim, NomVariante>>> = {
  saute: { smash: 'smash-saute', revers: 'revers-saute' },
  fente: {
    'coup-droit': 'coup-droit-fente',
    revers: 'revers-fente',
    bandeja: 'bandeja-fente',
    vibora: 'bandeja-fente',
    smash: 'smash-fente',
  },
  bas: { 'coup-droit': 'coup-droit-bas', revers: 'revers-bas' },
  course: { 'coup-droit': 'coup-droit-course', revers: 'revers-course' },
};

/**
 * Le seuil de chaque manière, puis celui, plus souple, qui la garde une fois prise : le dessin n'hésite pas.
 * Saut et accroupi : hauteur de la balle (m) ; fente : distance au corps (m) ; course : vitesse vers l'avant (m/s).
 */
const SEUILS: Record<Maniere, readonly [prend: number, garde: number]> = {
  saute: [1.75, 1.6],
  fente: [0.45, 0.3],
  bas: [0.45, 0.6],
  course: [2.6, 1.8],
};
/** On ne juge que juste avant le contact (s) : avant, le joueur est encore en train de se placer. */
const REGARD_S = 0.3;
/** Une balle déjà passée et plus loin que ça (m) n'est plus pour lui. */
const HORS_PORTEE = 2;

/** Où la balle va passer, vu les vitesses des deux : distance au corps et hauteur (m) ; null si c'est trop tôt. */
export function passage(jeu: Partie, s: Joueur): { d: number; z: number } | null {
  const b = jeu.balle;
  if (jeu.phase !== 'jeu' || b.camp !== s.eq || b.service) return null;
  const [dx, dy, vx, vy] = [b.x - s.x, b.y - s.y, b.vx - s.vx, b.vy - s.vy];
  const t = Math.max(0, -(dx * vx + dy * vy) / Math.max(1e-6, vx * vx + vy * vy));
  const d = Math.hypot(dx + vx * t, dy + vy * t);
  if (t > REGARD_S || d > HORS_PORTEE) return null;
  return { d, z: Math.max(0, b.z + b.vz * t - (G * t * t) / 2) };
}

/**
 * Les manières qui conviennent à cette balle, par priorité. `avant` : celles de l'image précédente ; `versAvant` : il
 * court (1) ou recule (-1), vu de là où il regarde.
 */
export function manieres(
  jeu: Partie,
  s: Joueur,
  avant: readonly Maniere[],
  versAvant: number,
): readonly Maniere[] {
  const p = s.saut > 0 ? null : passage(jeu, s);
  if (!p) return [];
  const mesures: Record<Maniere, number> = {
    saute: p.z,
    fente: p.d,
    bas: p.z,
    course: Math.hypot(s.vx, s.vy) * versAvant,
  };
  return ORDRE.filter((m) => {
    const seuil = SEUILS[m][avant.includes(m) ? 1 : 0];
    return m === 'bas' ? mesures[m] < seuil : mesures[m] > seuil;
  });
}

/** Le dessin du coup : la première manière que ce personnage a dans sa planche, sinon le coup normal. */
export function dessinDuCoup(f: FicheAnims, anim: NomAnim, liste: readonly Maniere[]): NomAnim | NomVariante {
  for (const m of liste) {
    const nom = VARIANTES[m][anim];
    if (nom && f.anims[nom]) return nom;
  }
  return anim;
}
