import { clamp } from '@core/aleatoire';
import { LARG } from '@core/constants';
import { frappable } from '@core/coups';
import { BONUS_PORTEE, cibleCoup, coupPrevu, viseServ } from '@core/humain';
import { cibleService } from '@core/service';
import type { Joueur, Partie } from '@core/types';
import { auraJoueur } from './aura';
import { dessineCharge } from './charge-super';
import { dessineDecals } from './decals';
import { dessineBalle, ombre, ombreBalle } from './balle-render';
import type { Decor } from './decor';
import { DUREE_BULLE, type Effets } from './effets';
import { dessineAnime, dessineJoueur } from './joueurs-render';
import type { Planche } from './planches';
import { dessineBandeau } from './bandeau-led';
import { dessineFoule } from './foule';
import { dessineOndes } from './impacts';
import { C, EQUIPES } from './palette';
import { texte } from './police';
import { croixSol, px } from './primitives';
import type { VueJoueurs } from './regard';
import { ellipse, reperePlacement } from './repere';
import { HAUT_JOUEUR, type SpritesEquipe } from './sprites';
import type { Vue } from './vue';

export interface Scene {
  jeu: Partie;
  decor: Decor;
  sprites: [SpritesEquipe, SpritesEquipe];
  /** la planche animée de chaque siège (null : poses fixes) */
  planches: readonly (Planche | null)[];
  effets: Effets;
  /** regard et pose de course des joueurs, propres à cet écran */
  vueJoueurs: VueJoueurs;
  /** un match est en cours (pas le menu) : on montre les aides du joueur */
  enMatch: boolean;
  /** les commandes sont actives (ni pause ni fin) */
  enJeu: boolean;
}

/** La piste et tout ce qui s'y passe, du fond vers l'avant. */
export function dessineScene(v: Vue, sc: Scene): void {
  const { g } = v;
  const { jeu, decor, effets } = sc;
  dessineFoule(v, decor.foule, jeu.temps, effets.excite);
  g.drawImage(decor.terrain, 0, 0);
  dessineDecals(v, effets.decals); // sous les vitres : le cratère reste dans la piste
  g.drawImage(decor.murs, 0, 0);
  dessineBandeau(v, jeu, effets);
  const b = jeu.balle;
  const hum = jeu.humain;

  dessineOndes(v, effets.ondes, 'sol');
  if (hum) dessineReperes(v, jeu, hum);
  for (const s of jeu.joueurs) {
    ombre(v, s.x, s.y, 8, 0.35);
    // un disque à la couleur de l'équipe : on sait qui joue avec qui, quel que soit son habit
    const [ox, oy] = v.K.proj(s.x, s.y, 0);
    ellipse(g, ox, oy, 9, 3.6, EQUIPES[s.eq].maillot);
  }
  ombreBalle(v, jeu);
  if (hum && sc.enJeu) anneauJoueur(v, jeu, hum);

  const joueur = (s: Joueur) => {
    const planche = sc.planches[s.id];
    if (planche) dessineAnime(v, jeu, s, planche, sc.vueJoueurs);
    else dessineJoueur(v, jeu, s, sc.sprites[s.eq], sc.vueJoueurs);
  };
  // du fond vers l'avant
  const liste = jeu.joueurs.map((s) => ({
    y: s.y,
    f: () => {
      if (sc.enMatch) auraJoueur(v, jeu, s);
      joueur(s);
    },
  }));
  liste.push({ y: clamp(b.y, 0, LARG) + 0.01, f: () => dessineBalle(v, jeu) });
  liste.sort((a, c) => a.y - c.y);
  for (const e of liste) e.f();

  dessineOndes(v, effets.ondes, 'air');
  for (const p of effets.particules) {
    g.globalAlpha = Math.min(1, p.vie * 4);
    px(g, p.x, p.y, p.t ?? 1, p.t ?? 1, p.c);
  }
  g.globalAlpha = 1;
  g.drawImage(decor.devant, 0, 0);
  dessineCharge(v, jeu, joueur, () => dessineBalle(v, jeu));

  if (hum && sc.enMatch) aidesJoueur(v, jeu, hum);
  // en réseau, une flèche rouge repère chaque autre humain
  if (sc.enMatch) for (const h of jeu.humains) if (h !== hum) flecheAutreHumain(v, jeu, h);
  for (const bb of effets.bulles) {
    g.globalAlpha = Math.min(1, bb.vie * 3);
    // le nom du coup claque en grand (coup parfait), puis reprend sa taille
    const grand = bb.fort && bb.vie > DUREE_BULLE - 0.16;
    texte(g, bb.txt, bb.x, bb.y - (grand ? 5 : 0), bb.c, grand ? 2 : 1);
    g.globalAlpha = 1;
  }
}

/** Le point visé sur le terrain adverse : un losange creux. */
function cibleVisee(g: CanvasRenderingContext2D, x: number, y: number, c: string): void {
  const sx = Math.round(x);
  const sy = Math.round(y);
  for (let k = 0; k <= 3; k++) {
    px(g, sx - 3 + k, sy - k, 1, 1, c);
    px(g, sx + 3 - k, sy - k, 1, 1, c);
    px(g, sx - 3 + k, sy + k, 1, 1, c);
    px(g, sx + 3 - k, sy + k, 1, 1, c);
  }
}

/** Repère du rebond (pour aller chercher la balle) et cible du service. */
function dessineReperes(v: Vue, jeu: Partie, hum: Joueur): void {
  const b = jeu.balle;
  const clignote = (f: number) => (Math.floor(jeu.temps * f) & 1 ? C.or : C.blanc);
  // où se placer pour jouer la balle (rebonds et vitre compris), et quand frapper
  const plan = jeu.plan[hum.eq];
  if (jeu.phase === 'jeu' && b.camp === hum.eq && plan && !b.ace && !b.super) {
    const [sx, sy] = v.K.proj(plan.x, plan.y, 0);
    // la prévision date du dernier calcul (dix par seconde) : on en retire le temps passé depuis
    const reste = Math.max(0, plan.t - (0.1 - jeu.tPred));
    reperePlacement(v.g, Math.round(sx), Math.round(sy), reste, plan.s === hum);
  }
  // où ira votre coup avec la direction actuelle du joystick
  if (jeu.phase === 'jeu' && b.camp === hum.eq && b.sol < 2) {
    const c = cibleCoup(hum, coupPrevu(jeu, hum, hum.intent?.type ?? 'plat', hum.charge));
    const [cx, cy] = v.K.proj(c.tx, c.ty, 0);
    cibleVisee(v.g, cx, cy, clignote(5));
  }
  if (jeu.phase === 'service' && jeu.serveur === hum && jeu.pret) {
    const c = cibleService(hum, viseServ(hum));
    const [sx, sy] = v.K.proj(c.x, c.y, 0);
    croixSol(v.g, sx, sy, clignote(6));
  }
}

/** Anneau sous le joueur humain : doré quand la balle est à portée. */
function anneauJoueur(v: Vue, jeu: Partie, hum: Joueur): void {
  const [sx, sy] = v.K.proj(hum.x, hum.y, 0);
  const ok = frappable(jeu, hum, BONUS_PORTEE);
  const c = ok ? C.or : 'rgba(255,255,255,0.4)';
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2 + jeu.temps * 2;
    if (k % 2 === 0 || ok) px(v.g, sx + Math.cos(a) * 10, sy + Math.sin(a) * 3.5, 1, 1, c);
  }
  // CHANGE : une onde violette signale le joueur dont on vient de prendre la main
  const age = jeu.temps - jeu.tChange;
  if (age >= 0 && age < 0.7) {
    const k = age / 0.7;
    v.g.globalAlpha = 1 - k;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      px(v.g, sx + Math.cos(a) * (10 + k * 22), sy + Math.sin(a) * (3.5 + k * 8), 2, 2, '#b79bff');
    }
    v.g.globalAlpha = 1;
  }
}

/** Le chevron au-dessus d'une tête : plein, avec son contour. */
function curseurJoueur(g: CanvasRenderingContext2D, x: number, y: number, c: string): void {
  for (let k = 0; k <= 4; k++) px(g, x - 5 + k, y - 1 + k, 11 - 2 * k, 1, C.contour);
  px(g, x - 5, y - 2, 11, 1, C.contour);
  for (let k = 0; k < 4; k++) px(g, x - 3 + k, y - 1 + k, 7 - 2 * k, 1, c);
}

/** Une flèche au-dessus de votre tête, la jauge de puissance et la vitre visée. */
function aidesJoueur(v: Vue, jeu: Partie, hum: Joueur): void {
  const { g } = v;
  const [sx, sy] = v.K.proj(hum.x, hum.y, 0);
  const yy = Math.round(sy) - HAUT_JOUEUR - 9 + (Math.floor(jeu.temps * 3) & 1);
  curseurJoueur(g, Math.round(sx), yy, C.or);
  if (!hum.intent) return;
  const w = 18;
  const x0 = Math.round(sx - w / 2);
  const y0 = yy - 7;
  px(g, x0 - 1, y0 - 1, w + 2, 5, C.contour);
  px(g, x0, y0, w, 3, '#2a3160');
  px(g, x0, y0, Math.round(w * hum.charge), 3, hum.charge > 0.8 ? '#ff7a3c' : C.or);
  px(g, x0, y0, Math.round(w * hum.charge), 1, '#fff2b0');
  // la balle part toute seule dès qu'elle est à portée ; le nom du coup n'apparaît qu'à l'impact (voir `evenements.ts`)
  const bouton = hum.intent.type;
  if (bouton === 'smash' && jeu.jaugeSmash[hum.eq] >= 1) {
    // jauge pleine : SMASH est le super coup
    if (Math.floor(jeu.temps * 8) % 2 === 0) texte(g, 'SUPER !', sx, y0 - 10, '#ffffff', 1, 'c');
    else texte(g, 'SUPER !', sx, y0 - 10, C.or, 1, 'c');
    return;
  }
}

/** Flèche rouge vif au-dessus d'un autre joueur humain : bien visible sur la piste. */
function flecheAutreHumain(v: Vue, jeu: Partie, autre: Joueur): void {
  const [sx, sy] = v.K.proj(autre.x, autre.y, 0);
  const yy = Math.round(sy) - HAUT_JOUEUR - 9 + (Math.floor(jeu.temps * 3) & 1);
  curseurJoueur(v.g, Math.round(sx), yy, '#ff3b3b');
}
