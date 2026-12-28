import type { Joueur, Partie } from '@core/types';
import type { FicheAnims, NomAnim, NomFente } from './planches';

/** La balle passe à plus de cette distance (m) du corps : il se fend pour aller la chercher. */
export const SEUIL_FENTE = 0.45;
/** Une fois en fente, il y reste tant que la balle ne revient pas franchement sur lui. */
const SEUIL_RETOUR = 0.3;
/** On ne juge la distance que juste avant le contact (s) : avant, le joueur est encore en train de se placer. */
const REGARD_S = 0.3;
/** Une balle déjà passée et plus loin que ça (m) n'est plus pour lui. */
const HORS_PORTEE = 2;

const FENTES: Partial<Record<NomAnim, NomFente>> = {
  'coup-droit': 'coup-droit-fente',
  revers: 'revers-fente',
  bandeja: 'bandeja-fente',
  vibora: 'bandeja-fente',
  smash: 'smash-fente',
};

/** À quelle distance (m) du corps la balle va passer, vu les vitesses des deux ; 0 si c'est trop tôt pour le dire. */
export function passage(jeu: Partie, s: Joueur): number {
  const b = jeu.balle;
  if (jeu.phase !== 'jeu' || b.camp !== s.eq || b.service) return 0;
  const [dx, dy, vx, vy] = [b.x - s.x, b.y - s.y, b.vx - s.vx, b.vy - s.vy];
  const t = Math.max(0, -(dx * vx + dy * vy) / Math.max(1e-6, vx * vx + vy * vy));
  const d = Math.hypot(dx + vx * t, dy + vy * t);
  return t > REGARD_S || d > HORS_PORTEE ? 0 : d;
}

/** Se fend-il ? `avant` : il l'était déjà à l'image précédente. */
export const seFend = (jeu: Partie, s: Joueur, avant: boolean): boolean =>
  s.saut <= 0 && passage(jeu, s) > (avant ? SEUIL_RETOUR : SEUIL_FENTE);

/** Le même coup, en fente, si ce personnage l'a dans sa planche ; sinon le coup normal. */
export function enFente(f: FicheAnims, anim: NomAnim, fente: boolean): NomAnim | NomFente {
  const nom = fente ? FENTES[anim] : undefined;
  return nom && f.anims[nom] ? nom : anim;
}
