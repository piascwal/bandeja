import { HAUT_SMASH } from '@core/constants';
import { DUREE_PLONGEON } from '@core/plongeon';
import type { Coup, Joueur, Partie } from '@core/types';
import { allegement, APPROCHE_COUP, coteCoup, sautDeJoie } from './animation';
import { dessinDuCoup, manieres } from './manieres';
import type { FicheAnims, NomAnim, NomVariante } from './planches';
import type { VueJoueurs } from './regard';

/** L'image à montrer : l'animation, l'indice de son image, et la hauteur (px du décor) que le jeu ajoute. */
export interface ImageChoisie {
  anim: NomAnim | NomVariante;
  i: number;
  haut: number;
}

/** Distance (m) parcourue pendant une foulée complète. */
const FOULEE = 2.2;
const ELAN = 0.16;
const RELEVE = 0.2;
/** Hauteur (px du décor) du bond d'un smash, en plus de celui du dessin. */
const BOND_SMASH = 7;

const ANIM_COUP: Record<Coup, NomAnim | null> = {
  plat: null, // coup droit ou revers, selon le côté
  coupe: null,
  lobe: 'lobe',
  amorti: 'amorti',
  smash: 'smash',
  vibora: 'vibora',
  bandeja: 'bandeja',
  vitre: 'vitre',
  cote: 'vitre',
};

const borne = (i: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor(i)));

/** L'animation qui accompagne ce coup. */
function animDuCoup(coup: Coup | null, vj: VueJoueurs, s: Joueur): NomAnim {
  return (coup && ANIM_COUP[coup]) ?? (vj.etat(s).cote === 'droit' ? 'coup-droit' : 'revers');
}

/** Pendant le coup : la fin du geste, à partir de l'impact (la balle vient de partir). */
function frappe(f: FicheAnims, s: Joueur, vj: VueJoueurs): ImageChoisie {
  const e = vj.etat(s);
  const anim = dessinDuCoup(f, e.anim ?? 'coup-droit', e.manieres);
  const { images, impact } = f.anims[anim]!;
  const k = 1 - s.swing;
  const haut =
    anim === 'smash' && s.saut <= 0 ? BOND_SMASH * Math.sin(Math.PI * Math.min(1, 0.5 + k * 0.7)) : 0;
  return { anim, i: borne(impact + k * (images.length - impact), images.length), haut: Math.max(0, haut) };
}

/** Avant le coup : les images d'armé avancent avec la charge, ou à l'approche de la balle. */
function arme(f: FicheAnims, jeu: Partie, s: Joueur, vj: VueJoueurs, dist: number): ImageChoisie {
  vj.etat(s).cote = coteCoup(jeu, s);
  const type = s.intent?.type;
  const coup: NomAnim =
    type === 'lobe' || type === 'amorti'
      ? type
      : jeu.balle.z > HAUT_SMASH && dist < 3
        ? 'bandeja'
        : animDuCoup(null, vj, s);
  const avance = Math.max(s.intent ? s.charge : 0, 1 - dist / APPROCHE_COUP);
  const anim = dessinDuCoup(f, coup, vj.etat(s).manieres);
  // l'image d'impact est réservée au coup
  const { impact } = f.anims[anim]!;
  return { anim, i: borne(avance * impact, impact), haut: 0 };
}

function plonge(f: FicheAnims, s: Joueur): ImageChoisie {
  const n = f.anims.plongeon.images.length;
  const fait = DUREE_PLONGEON - s.plonge;
  // l'envol (première moitié), la glissade, puis la dernière image : il se relève
  const vol = Math.ceil(n / 2);
  const i =
    fait < ELAN
      ? borne((fait / ELAN) * vol, vol)
      : s.plonge < RELEVE
        ? n - 1
        : vol + borne(((fait - ELAN) / (DUREE_PLONGEON - ELAN - RELEVE)) * (n - 1 - vol), n - 1 - vol);
  return { anim: 'plongeon', i: borne(i, n), haut: 0 };
}

/** Quelle image de sa planche montrer pour ce joueur, à cet instant. */
export function choisitImage(f: FicheAnims, jeu: Partie, s: Joueur, vj: VueJoueurs): ImageChoisie {
  const libre = (anim: NomAnim, t: number, haut = 0): ImageChoisie => {
    const { images, fps, boucle } = f.anims[anim];
    const i = Math.floor(Math.max(0, t) * fps);
    return { anim, i: boucle ? i % images.length : borne(i, images.length), haut };
  };
  if (s.plonge > 0) return plonge(f, s);
  if (jeu.approche?.id === s.id || (s.saut > 0 && s.swing > 0 && s.swing < 0.4))
    return { anim: 'smash', i: borne(f.anims.smash.impact - 1, f.anims.smash.images.length), haut: 0 };
  if (s.swing > 0) return frappe(f, s, vj);
  const v = Math.hypot(s.vx, s.vy);
  if ((jeu.phase === 'point' || jeu.phase === 'fin') && !jeu.rejoue && v < 1.2) {
    const gagne = s.eq === jeu.gagnant;
    const t = jeu.temps - vj.debutPoint;
    // la joie se rejoue en bonds ; la déception reste sur sa dernière image
    const { images, fps } = f.anims.victoire;
    return gagne
      ? libre('victoire', t % (images.length / fps), sautDeJoie(jeu, s) * 0.5)
      : libre('deception', t);
  }
  const b = jeu.balle;
  if (jeu.phase === 'service' && jeu.serveur === s && jeu.jauge) {
    const n = Math.max(1, f.anims.service.impact);
    return { anim: 'service', i: Math.floor(jeu.jauge.t * 6) % n, haut: 0 };
  }
  const dist = Math.hypot(b.x - s.x, b.y - s.y);
  const plan = jeu.plan[s.eq];
  if (jeu.phase === 'jeu' && b.camp === s.eq && (s.intent || (plan && plan.s === s && dist < APPROCHE_COUP)))
    return arme(f, jeu, s, vj, dist);
  if (vj.court(s)) {
    const anim: NomAnim = vj.versAvant(s) < 0 ? 'recul' : 'course';
    const n = f.anims[anim].images.length;
    return { anim, i: Math.floor((s.pas / FOULEE) * n) % n, haut: 0 };
  }
  return libre('attente', jeu.temps + s.id * 0.31, allegement(jeu, s));
}

/** Retient le geste au moment où il part : la balle change ensuite de camp, mais l'animation va au bout. */
export function retientGeste(jeu: Partie, s: Joueur, vj: VueJoueurs): void {
  const e = vj.etat(s);
  if (s.swing > e.swing && s.swing > 0.5) {
    const b = jeu.balle;
    e.anim = b.service ? 'service' : b.super > 0 ? 'smash' : animDuCoup(b.coup, vj, s);
    // la manière est celle de l'image d'avant le contact : la balle, elle, est déjà repartie
    if (b.service || b.super > 0 || s.saut > 0) e.manieres = [];
  } else if (s.swing <= 0) e.manieres = manieres(jeu, s, e.manieres, vj.versAvant(s));
  e.swing = s.swing;
}
