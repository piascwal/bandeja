import type { Joueur, Partie } from '@core/types';
import { retientGeste } from './animation-planche';
import type { Maniere } from './manieres';
import type { NomAnim } from './planches';

interface Visuel {
  /** où regarde le joueur à l'écran (+1 : à droite) */
  regard: number;
  /** pose de course affichée (avec hystérésis, pour ne pas clignoter) */
  court: boolean;
  /** le côté armé (coup droit ou revers) : le geste part de là, même quand la balle est déjà repartie */
  cote: 'droit' | 'revers';
  /** l'animation du coup en cours (personnages à planches), et le geste à l'image précédente */
  anim: NomAnim | null;
  swing: number;
  /** comment il joue ce coup (fente, saut...) : gardé jusqu'à la fin du geste */
  manieres: readonly Maniere[];
  /** demi-tour en cours : 0 (de profil fermé) → 1 (ouvert) */
  ouvert: number;
}

/** Durée d'un demi-tour à l'écran (s de jeu). */
const DEMI_TOUR = 0.09;

/**
 * État purement visuel des joueurs, propre à chaque écran : le regard et la
 * pose de course dépendent du point de vue (écran en miroir ou non), la
 * simulation ne les connaît pas et le réseau ne les transmet pas.
 */
export class VueJoueurs {
  private readonly etats = new Map<number, Visuel>();
  private temps = 0;
  /** instant (`temps` de la partie) où le point s'est terminé */
  debutPoint = 0;
  private fini = false;

  /** `miroir` : x = 0 est à droite de l'écran (cas de l'équipe 0). */
  constructor(public miroir = true) {}

  /** +1 : le sens x de la piste va vers la droite de l'écran. */
  private get sens(): 1 | -1 {
    return this.miroir ? -1 : 1;
  }

  etat(s: Joueur): Visuel {
    let e = this.etats.get(s.id);
    if (!e) {
      e = {
        regard: this.sens * s.face,
        court: false,
        cote: 'droit',
        anim: null,
        swing: 0,
        manieres: [],
        ouvert: 1,
      };
      this.etats.set(s.id, e);
    }
    return e;
  }

  /** Regard à l'écran (jamais nul : à défaut, vers le filet). */
  regard(s: Joueur): number {
    return this.etat(s).regard || this.sens * s.face;
  }

  /** Largeur du dessin pendant un demi-tour (1 : normal). */
  ouverture(s: Joueur): number {
    return 0.35 + 0.65 * this.etat(s).ouvert;
  }

  /** Il court : seulement pour un vrai déplacement rapide, avec hystérésis pour ne pas clignoter. */
  court(s: Joueur): boolean {
    const v = Math.hypot(s.vx, s.vy);
    const e = this.etat(s);
    if (e.court ? v < 1.8 : v > 2.8) e.court = !e.court;
    return e.court;
  }

  /** +1 s'il court vers là où il regarde, -1 s'il recule. */
  versAvant(s: Joueur): number {
    return Math.abs(s.vx) < 0.5 ? 0 : Math.sign(this.sens * s.vx * this.regard(s));
  }

  /**
   * Pendant l'échange, c'est la balle qui décide, sauf quand elle est au-dessus
   * de lui ou juste derrière : la pose de smash la couvre, inutile de se
   * retourner. Hors échange, il regarde là où il court, sinon le filet.
   */
  maj(jeu: Partie, s: Joueur): void {
    const e = this.etat(s);
    const b = jeu.balle;
    if (s.plonge > 0) {
      // il plonge la tête la première
      if (Math.abs(s.vx) > 0.5) e.regard = Math.sign(this.sens * s.vx);
      return;
    }
    if (s.tourne > 0) {
      e.regard = this.sens * s.faceCoup; // rebond voulu contre sa vitre
      return;
    }
    if (jeu.phase === 'jeu') {
      const dx = this.sens * (b.x - s.x); // en mètres, dans le sens de l'écran
      const proche = Math.hypot(b.x - s.x, b.y - s.y) < 1.6;
      const auDessus = proche && b.z > 1.6;
      const justeDerriere = Math.sign(dx) === -e.regard && Math.abs(dx) < 1;
      if (!auDessus && !justeDerriere && Math.abs(dx) > 0.15) e.regard = Math.sign(dx);
    } else {
      const vx = this.sens * s.vx;
      if (Math.abs(vx) > 0.8) e.regard = Math.sign(vx);
      else if (jeu.phase === 'service') e.regard = this.sens * s.face;
    }
  }

  /** Nouvelle partie : on oublie le regard des joueurs de la précédente. */
  reinitialise(): void {
    this.etats.clear();
  }

  majTous(jeu: Partie): void {
    const dt = Math.max(0, Math.min(0.05, jeu.temps - this.temps));
    this.temps = jeu.temps;
    const fini = jeu.phase === 'point' || jeu.phase === 'fin';
    if (fini && !this.fini) this.debutPoint = jeu.temps;
    this.fini = fini;
    for (const s of jeu.joueurs) {
      const avant = this.regard(s);
      this.maj(jeu, s);
      retientGeste(jeu, s, this);
      const e = this.etat(s);
      if (this.regard(s) !== avant) e.ouvert = 0;
      else e.ouvert = Math.min(1, e.ouvert + dt / DEMI_TOUR);
    }
  }
}
