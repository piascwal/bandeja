import type { Equipe, Partie } from '@core/types';

/** Durée (s) du basculement d'un chiffre du tableau. */
export const BASCULE = 0.4;
/** Durée (s) de l'éclat de la jauge quand elle gagne. */
export const ECLAT = 0.35;

interface Cote {
  /** points affichés avant et maintenant (indice dans LIB_PTS) */
  avant: number;
  points: number;
  /** temps écoulé depuis le changement */
  age: number;
  jeux: number;
  ageJeu: number;
  /** jauge du super coup, qui rejoint la vraie valeur en douceur */
  jauge: number;
  ageJauge: number;
}

const neuf = (): Cote => ({ avant: 0, points: 0, age: 99, jeux: 0, ageJeu: 99, jauge: 0, ageJauge: 99 });

/** Ce que le HUD se rappelle d'une image à l'autre pour animer ce qui change, en solo comme en réseau. */
export class MemoireHud {
  readonly cotes: [Cote, Cote] = [neuf(), neuf()];

  suit(jeu: Partie, dt: number): void {
    for (const eq of [0, 1] as const) this.suitCote(this.cotes[eq], jeu, eq, dt);
  }

  private suitCote(c: Cote, jeu: Partie, eq: Equipe, dt: number): void {
    c.age += dt;
    c.ageJeu += dt;
    c.ageJauge += dt;
    if (jeu.pts[eq] !== c.points) {
      c.avant = c.points;
      c.points = jeu.pts[eq];
      c.age = 0;
    }
    if (jeu.jeux[eq] !== c.jeux) {
      c.jeux = jeu.jeux[eq];
      c.ageJeu = 0;
    }
    const but = jeu.jaugeSmash[eq];
    if (but > c.jauge + 0.005 && c.ageJauge > ECLAT) c.ageJauge = 0;
    c.jauge += (but - c.jauge) * Math.min(1, dt * 8);
    if (Math.abs(but - c.jauge) < 0.004) c.jauge = but;
  }
}
