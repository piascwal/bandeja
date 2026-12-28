import { TYPES_SERV } from '@core/humain';
import type { Bouton, Joueur, Partie } from '@core/types';
import { clamp } from '@core/aleatoire';
import { optionsBoutons, RAYON_JOY, zonesBoutons, type Rond } from '@input/disposition';
import { icone } from './icones';
import { C } from './palette';
import { micro } from './police';
import { anneau, disque, px } from './primitives';
import type { Vue } from './vue';

/** Ce que l'affichage doit savoir des doigts posés sur l'écran. */
export interface EtatTactile {
  tactile: boolean;
  joy: { bx: number; by: number; x: number; y: number } | null;
  actifs: Set<string>;
}

/** Les boutons absents de la disposition (voir `zonesBoutons`) ne sont pas dessinés. */
const ORDRE: Bouton[] = ['change', 'plat', 'lobe', 'amorti', 'smash'];
/** Une balle plus proche d'un bouton que cette distance (px) le rend transparent : il gêne moins, on le voit encore. */
const DISTANCE_VOILE = 70;
const ALPHA_VOILE = 0.22;
/** La balle arrive dans la zone de votre joueur : tous les boutons s'effacent entre ces deux distances (m). */
const ZONE_LOIN = 7;
const ZONE_PRES = 3.5;
const ALPHA_ZONE = 0.2;
/** Un bouton effacé garde son cercle et son dessin : on sait toujours où appuyer. */
const ALPHA_TRAIT = 0.5;
/** De même quand votre joueur passe dessous : on ne le perd jamais de vue. */
const DISTANCE_CORPS = 24;
const ALPHA_CORPS = 0.45;
const COUL: Record<Bouton, [string, string]> = {
  plat: ['#ff5470', '#e03a58'],
  amorti: ['#2fd0c6', '#1a9d96'],
  lobe: ['#3fb4e8', '#2a8fc4'],
  smash: ['#ffa24a', '#d9741c'],
  change: ['#9b7bff', '#6f4fd8'],
};
const LIB_JEU: Record<Bouton, string> = {
  plat: 'FRAPPE',
  amorti: 'AMORTI',
  lobe: 'LOBE',
  smash: 'SMASH',
  change: 'CHANGE',
};
const LIB_SERVICE: Record<Bouton, string> = {
  plat: 'PLAT',
  amorti: 'COUPE',
  lobe: '',
  smash: '',
  change: 'CHANGE',
};

/** À quel point la zone du joueur est dégagée (1 : boutons pleins), adouci d'une image à l'autre. */
const zone = { k: 1, t: 0 };
function voileZone(jeu: Partie, s: Joueur): number {
  const b = jeu.balle;
  const d = Math.hypot(b.x - s.x, b.y - s.y);
  const but =
    jeu.phase === 'jeu' && b.camp === s.eq ? clamp((d - ZONE_PRES) / (ZONE_LOIN - ZONE_PRES), 0, 1) : 1;
  const dt = clamp(jeu.temps - zone.t, 0, 0.1);
  zone.t = jeu.temps;
  zone.k += (but - zone.k) * Math.min(1, dt * 14);
  return ALPHA_ZONE + (1 - ALPHA_ZONE) * zone.k;
}

/** Un bouton rond en relief : socle sombre, corps, reflet ; enfoncé, il descend d'un cran. */
function rond(
  v: Vue,
  z: Rond,
  app: boolean,
  coul: readonly [string, string],
  ic: Bouton | 'coupe',
  nom: string,
  clair: boolean,
  /** 1, ou moins pour un bouton qui ne sert pas en ce moment */
  discret: number,
): void {
  const { g } = v;
  const y = z.y + (app ? 2 : 0);
  const plein = g.globalAlpha;
  if (plein < ALPHA_TRAIT) {
    // effacé : le jeu se voit à travers, il reste le cercle, l'icône et le nom
    disque(g, z.x, y, z.r - 1, coul[1]);
    g.globalAlpha = Math.max(plein, ALPHA_TRAIT * discret);
    anneau(g, z.x, y, z.r - 1, coul[0], 1, 1);
  } else relief(g, z, y, app, coul);
  const trait = clair ? '#5a2c00' : C.blanc;
  const ombre = clair ? 'rgba(255,240,180,0.7)' : coul[1];
  icone(g, ic, z.x, y - 4, trait, ombre, 2);
  micro(g, nom, z.x, y + z.r - 9, trait, clair ? ombre : '#05060f');
}

/** Le bouton plein : socle, tranche, corps et reflet. */
function relief(
  g: CanvasRenderingContext2D,
  z: Rond,
  y: number,
  app: boolean,
  coul: readonly [string, string],
): void {
  disque(g, z.x, z.y + 2, z.r, C.contour);
  if (!app) disque(g, z.x, z.y + 2, z.r - 1, coul[1]);
  disque(g, z.x, y, z.r, C.contour);
  disque(g, z.x, y, z.r - 1, coul[1]);
  disque(g, z.x, y - 1, z.r - 2, coul[0]);
  // le reflet, en haut à gauche
  g.globalAlpha *= 0.5;
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI * (0.6 + k * 0.04);
    px(g, z.x + Math.cos(a) * (z.r - 4), y - 1 + Math.sin(a) * (z.r - 4), 2, 1, C.blanc);
  }
  g.globalAlpha *= 2;
}

export function dessineCommandes(v: Vue, jeu: Partie, t: EtatTactile): void {
  const s = jeu.humain;
  if (!s || !t.tactile) return;
  dessineJoystick(v, jeu, t);
  const z = zonesBoutons(v.W, v.H, optionsBoutons(jeu));
  const service = jeu.phase === 'service' && jeu.serveur === s;
  const superPret = !service && jeu.jaugeSmash[s.eq] >= 1;
  // la balle, à l'écran : les boutons près d'elle s'effacent (sans disparaître) pour ne pas cacher le jeu
  const [bx, by] = v.K.proj(jeu.balle.x, jeu.balle.y, jeu.balle.z);
  const [jx, jy] = v.K.proj(s.x, s.y, 0);
  const degage = voileZone(jeu, s);
  let kSuper = 1;
  for (const k of ORDRE) {
    const rd = z[k];
    // le bouton du haut n'existe que pour le super coup : absent tant que la jauge n'est pas pleine
    if (!rd || (k === 'smash' && !superPret)) continue;
    const or = k === 'smash';
    const lib = or ? 'SUPER' : service ? LIB_SERVICE[k] : LIB_JEU[k];
    const app = t.actifs.has(k);
    const choisi = estChoisi(jeu, s, k);
    const ecart = (x: number, y: number, d: number) =>
      clamp((Math.hypot(x - rd.x, y - rd.y) - rd.r) / d, 0, 1);
    const voile = Math.min(
      degage,
      ALPHA_VOILE + (1 - ALPHA_VOILE) * ecart(bx, by, DISTANCE_VOILE),
      ALPHA_CORPS + (1 - ALPHA_CORPS) * ecart(jx, jy - 16, DISTANCE_CORPS),
    );
    // CHANGE ne sert qu'en cours de point
    const inactif = k === 'change' && jeu.phase !== 'jeu';
    v.g.globalAlpha = (inactif ? 0.25 : or || app || choisi ? 1 : 0.85) * voile;
    if (or) kSuper = voile;
    // jauge pleine : le bouton SUPER apparaît, doré et animé, c'est lui qui lance le super coup
    const ic = service && k === 'amorti' ? 'coupe' : k;
    rond(v, rd, app, or ? ['#ffd35c', '#c07a10'] : COUL[k], ic, lib, or, inactif ? 0.4 : 1);
    if (choisi && s.intent) anneau(v.g, rd.x, rd.y, rd.r + 2, C.or, s.charge, 2);
    else if (choisi) anneau(v.g, rd.x, rd.y, rd.r + 2, C.blanc, 1, 1);
    v.g.globalAlpha = 1;
  }
  if (superPret && z.smash) animeSuper(v, z.smash, jeu.temps, kSuper);
}

/** Le bouton SUPER : halo qui bat, ondes qui s'en échappent, étincelles qui tournent autour. */
function animeSuper(v: Vue, z: Rond, t: number, voile: number): void {
  const { g } = v;
  const pouls = 0.5 + 0.5 * Math.sin(t * 12);
  g.globalAlpha = (0.5 + 0.5 * pouls) * voile;
  anneau(g, z.x, z.y, z.r + 3 + pouls * 2, '#ffffff', 1, 2);
  for (let k = 0; k < 2; k++) {
    const onde = (t * 1.6 + k * 0.5) % 1;
    g.globalAlpha = (1 - onde) * voile;
    anneau(g, z.x, z.y, z.r + 2 + onde * 14, C.or, 1, 1);
  }
  for (let k = 0; k < 8; k++) {
    const a = t * 4 + (k / 8) * Math.PI * 2;
    g.globalAlpha = (0.6 + 0.4 * Math.sin(t * 20 + k)) * voile;
    px(g, z.x + Math.cos(a) * (z.r + 6), z.y + Math.sin(a) * (z.r + 6), 2, 2, k % 2 ? '#ffffff' : C.or);
  }
  g.globalAlpha = 1;
}

/** Le coup armé (ou le service choisi) est entouré. */
function estChoisi(jeu: Partie, s: Joueur, k: Bouton): boolean {
  if (s.intent && s.intent.type === k) return true;
  return !!jeu.jauge && jeu.serveur === s && TYPES_SERV[k] === jeu.jauge.type;
}

function dessineJoystick(v: Vue, jeu: Partie, t: EtatTactile): void {
  const { g, H } = v;
  if (t.joy) {
    const j = t.joy;
    g.globalAlpha = 0.5;
    anneau(g, j.bx, j.by, RAYON_JOY, C.blanc, 1, 2);
    g.globalAlpha = 0.85;
    let dx = j.x - j.bx;
    let dy = j.y - j.by;
    const d = Math.hypot(dx, dy);
    if (d > RAYON_JOY) {
      dx *= RAYON_JOY / d;
      dy *= RAYON_JOY / d;
    }
    disque(g, j.bx + dx, j.by + dy, 9, C.contour);
    disque(g, j.bx + dx, j.by + dy, 8, '#dfe8ff');
    disque(g, j.bx + dx - 2, j.by + dy - 2, 3, C.blanc);
    g.globalAlpha = 1;
  } else if (jeu.temps < 20) {
    // rappel au début du match : où poser le pouce
    g.globalAlpha = 0.28 + 0.12 * Math.sin(jeu.temps * 3);
    anneau(g, 40, H - 40, RAYON_JOY, C.blanc, 1, 2);
    disque(g, 40, H - 40, 8, C.blanc);
    // quatre flèches qui s'écartent : ça se pousse dans tous les sens
    const o = 14 + Math.round(Math.sin(jeu.temps * 4) * 2);
    for (let k = 0; k < 4; k++) {
      px(g, 40 - o - 3 + k, H - 40 - k, 1, 1 + 2 * k, C.blanc);
      px(g, 40 + o + 3 - k, H - 40 - k, 1, 1 + 2 * k, C.blanc);
      px(g, 40 - k, H - 40 - o - 3 + k, 1 + 2 * k, 1, C.blanc);
      px(g, 40 - k, H - 40 + o + 3 - k, 1 + 2 * k, 1, C.blanc);
    }
    g.globalAlpha = 1;
  }
}
