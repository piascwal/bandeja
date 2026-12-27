import type { Bouton, Coup, Effet, Equipe, Phase, PoseCoup, TypeService } from '@core/types';

/** Ce que l'hôte envoie de chaque joueur de la piste : tout ce que l'écran d'un invité dessine. */
export interface JoueurInstantane {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 1 au moment du coup, redescend à 0 */
  swing: number;
  haut: boolean;
  poseCoup: PoseCoup;
  /** temps restant tourné vers sa vitre après un rebond voulu (s) */
  tourne: number;
  faceCoup: 1 | -1;
  /** coup armé par un humain (bouton), avec sa charge de puissance */
  intent: Bouton | null;
  charge: number;
  /** distance parcourue, pour l'animation des pas */
  pas: number;
  /** direction voulue, repère de la piste */
  ex: number;
  ey: number;
  /** hauteur du saut (m) */
  saut: number;
  /** temps restant au sol après un plongeon (s) */
  plonge: number;
}

export interface BalleInstantane {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: Effet;
  spinDir: number;
  roule: boolean;
  dehors: boolean;
  portres: boolean;
  /** variante du super coup en vol (0 : aucun) */
  super: number;
  /** rebond vif en attente (0 → 1,25) */
  vif: number;
  /** facteur de vitesse de l'échange (1 → 40) */
  accel: number;
  service: boolean;
  filet: boolean;
  mur: boolean;
  eqF: Equipe;
  camp: Equipe;
  sol: number;
  coup: Coup | null;
}

/** L'état de la partie à un instant : de quoi redessiner l'écran, rien de plus. */
export interface Instantane {
  /** numéro d'ordre (16 bits, tourne en boucle) */
  seq: number;
  /** temps de simulation (s) */
  t: number;
  phase: Phase;
  gagnant: Equipe;
  /** `id` du serveur */
  serveur: number;
  pret: boolean;
  faute: number;
  rejoue: boolean;
  /** coups de l'échange en cours */
  echange: number;
  /** scène du point (voir `dureePoint`) : 0 aucune, 1 ralenti, 2 fin de super coup puis ralenti */
  scene: number;
  /** jauges de smash des deux équipes (0 → 1) */
  smash: [number, number];
  /** parade d'un super coup en cours : le camp qui la tente et la phase du curseur (s) */
  parade: { eq: Equipe; t: number } | null;
  pts: [number, number];
  jeux: [number, number];
  nJeu: number;
  jauge: { type: TypeService; t: number } | null;
  joueurs: JoueurInstantane[];
  balle: BalleInstantane;
  stats: { gagnants: [number, number]; portres: [number, number]; fautes: [number, number]; vitres: number };
}
