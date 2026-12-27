import { JEUX, NIVEAUX } from '@core/constants';
import type { Partie } from '@core/types';
import { C, EQUIPES } from './palette';
import { largeurTexte, texte } from './police';
import { sprite } from './balle-dessin';
import { px } from './primitives';
import { bouton, voile, type ZoneBouton } from './ui';
import type { Vue } from './vue';

/** Les réglages affichés au menu et leurs bilans. */
export interface ReglagesMenu {
  niveau: number;
  jeux: number;
  son: boolean;
  victoires: number[];
  matchs: number[];
}

export interface ActionsMenu {
  joue: () => void;
  niveauSuivant: () => void;
  jeuxSuivants: () => void;
  reglages: () => void;
  multi: () => void;
}

const BLEU = { couleur: '#1f7fb3', clair: '#6fd0ff', fonce: '#0f4d73' };
const ROUGE = { couleur: '#d12f4c', clair: '#ff7a90', fonce: '#8c1b3a' };
const NUIT = { couleur: '#232a58', clair: '#4a58a8', fonce: '#141939' };
const LARGEUR = 220;

/** Le titre : les lettres arrivent en rebondissant, puis ondulent ; une balle rebondit de l'une à l'autre. */
function titre(v: Vue, t: number, y: number, e: number): void {
  const { g, W } = v;
  const nom = 'BANDEJA!';
  const pas = 6 * e;
  const x0 = Math.round(W / 2) - largeurTexte(nom, e) / 2;
  // la balle va et vient au-dessus des lettres
  const course = (t * 2.2) % (2 * (nom.length - 1));
  const p = course < nom.length - 1 ? course : 2 * (nom.length - 1) - course;
  const touche = Math.round(p);
  for (let i = 0; i < nom.length; i++) {
    const enfonce = touche === i && Math.abs(p - i) < 0.22 ? 2 : 0;
    const dy = Math.round(Math.sin(t * 3 + i * 0.6) * 1.2) + enfonce;
    const col = i < 3 ? EQUIPES[0].maillot : i < 7 ? C.balle : EQUIPES[1].maillot;
    texte(g, nom[i]!, x0 + i * pas + 2.5 * e, y + dy, col, e, 'c');
  }
  const saut = Math.abs(Math.sin(p * Math.PI)) * 9;
  sprite(g, Math.round(x0 + p * pas + 2.5 * e), Math.round(y - 5 - saut), t * 9);
}

/** Un réglage qu'on touche pour le changer : son nom au-dessus, sa valeur en grand. */
function choix(
  v: Vue,
  zones: ZoneBouton[],
  nom: string,
  val: string,
  x: number,
  y: number,
  w: number,
  act: () => void,
): void {
  bouton(v.g, zones, '', x, y, w, 28, act, NUIT);
  texte(v.g, nom, x + w / 2, y + 4, '#9aa8e0', 1, 'c', null);
  texte(v.g, `< ${val} >`, x + w / 2, y + 15, C.blanc, 1, 'c');
}

export function dessineMenu(
  v: Vue,
  zones: ZoneBouton[],
  r: ReglagesMenu,
  a: ActionsMenu,
  t: number,
  version: string,
): void {
  const { g, W, H } = v;
  voile(g, W, H, 0.4);
  const cx = Math.round(W / 2);
  const e = W > 300 ? 5 : 3;
  // le bloc (titre, choix, boutons) est centré dans la hauteur
  const total = 7 * e + 12 + 28 + 6 + 30 + 6 + 22;
  const ty = Math.max(16, Math.round((H - total) / 2) + 4);
  titre(v, t, ty, e);
  const x = cx - LARGEUR / 2;
  const moitie = LARGEUR / 2 - 3;
  let y = ty + 7 * e + 12;
  choix(v, zones, 'NIVEAU', NIVEAUX[r.niveau]!.nom, x, y, moitie, a.niveauSuivant);
  choix(v, zones, 'MATCH', `${JEUX[r.jeux]} JEUX`, cx + 3, y, moitie, a.jeuxSuivants);
  y += 34;
  // JOUER : l'action principale, avec un reflet qui la traverse
  bouton(g, zones, 'JOUER', x, y, LARGEUR, 30, a.joue, { ...ROUGE, e: 2 });
  const reflet = Math.round(((t * 0.45) % 1) * (LARGEUR + 120)) - 40;
  g.globalAlpha = 0.25;
  for (let k = 0; k < 27; k++) {
    const rx = reflet - k;
    const de = Math.max(0, rx);
    const fin = Math.min(LARGEUR, rx + 12);
    if (fin > de) px(g, x + de, y + 1 + k, fin - de, 1, C.blanc);
  }
  g.globalAlpha = 1;
  y += 36;
  bouton(g, zones, 'MULTI', x, y, moitie, 22, a.multi, BLEU);
  bouton(g, zones, 'REGLAGES', cx + 3, y, moitie, 22, a.reglages, NUIT);

  const vict = r.victoires[r.niveau] ?? 0;
  const mt = r.matchs[r.niveau] ?? 0;
  if (mt) texte(g, `VICTOIRES ${vict} / ${mt}`, 5, H - 10, '#9aa8e0', 1, 'g');
  texte(g, version, W - 5, H - 10, '#6f7aa6', 1, 'd');
}

export function dessinePause(
  v: Vue,
  zones: ZoneBouton[],
  reprendre: () => void,
  reglages: (() => void) | null,
  abandonner: () => void,
): void {
  const { g, W, H } = v;
  voile(g, W, H, 0.6);
  const cx = Math.round(W / 2);
  const cy = Math.round(H / 2);
  texte(g, 'PAUSE', cx, cy - 58, C.blanc, 3, 'c');
  bouton(g, zones, 'REPRENDRE', cx - 70, cy - 26, 140, 26, reprendre, ROUGE);
  if (reglages) bouton(g, zones, 'REGLAGES', cx - 70, cy + 6, 140, 22, reglages, NUIT);
  bouton(g, zones, 'ABANDONNER', cx - 70, cy + (reglages ? 34 : 6), 140, 22, abandonner, NUIT);
}

export function dessineFin(
  v: Vue,
  zones: ZoneBouton[],
  jeu: Partie,
  r: ReglagesMenu,
  rejouer: (() => void) | null,
  menu: () => void,
  t: number,
  libelleMenu = 'MENU',
): void {
  const { g, W, H } = v;
  voile(g, W, H, 0.62);
  const cx = Math.round(W / 2);
  const cy = Math.round(H / 2);
  const moi = jeu.humain?.eq ?? 0;
  const gagne = jeu.jeux[moi] > jeu.jeux[moi === 0 ? 1 : 0];
  const adv = moi === 0 ? 1 : 0;
  const mot = gagne ? 'VICTOIRE !' : 'DEFAITE';
  const y0 = Math.max(12, cy - 82);
  [...mot].forEach((l, i) => {
    const dy = gagne
      ? Math.round(Math.abs(Math.sin(t * 4 - i * 0.45)) * -4)
      : Math.round(Math.sin(t * 1.5 + i * 0.3));
    texte(g, l, cx - largeurTexte(mot, 4) / 2 + i * 24, y0 + dy, gagne ? C.or : EQUIPES[adv].maillot, 4, 'g');
  });
  texte(g, `${jeu.jeux[moi]} - ${jeu.jeux[adv]}`, cx, y0 + 36, C.blanc, 3, 'c');
  const st = jeu.stats;
  const y1 = y0 + 66;
  barre(v, 'GAGNANTS', st.gagnants[moi], st.gagnants[adv], y1, moi);
  barre(v, 'POR 3 / POR 4', st.portres[moi], st.portres[adv], y1 + 13, moi);
  barre(v, 'FAUTES', st.fautes[moi], st.fautes[adv], y1 + 26, moi);
  const yb = y1 + 44;
  if (rejouer) {
    bouton(g, zones, 'REJOUER', cx - 112, yb, 108, 28, rejouer, { ...ROUGE, e: 2 });
    bouton(g, zones, libelleMenu, cx + 4, yb, 108, 28, menu, NUIT);
  } else {
    texte(g, 'EN ATTENTE DE L HOTE', cx, yb, C.or, 1, 'c');
    bouton(g, zones, libelleMenu, cx - 54, yb + 12, 108, 22, menu, NUIT);
  }
  texte(
    g,
    `${NIVEAUX[r.niveau]!.nom}  ${r.victoires[r.niveau] ?? 0} / ${r.matchs[r.niveau] ?? 0}`,
    W - 5,
    H - 10,
    '#9aa8e0',
    1,
    'd',
  );
}

/** Une statistique du match : les deux équipes se partagent la barre, la vôtre à gauche. */
function barre(v: Vue, nom: string, a: number, b: number, y: number, moi: 0 | 1): void {
  const { g, W } = v;
  const cx = Math.round(W / 2);
  const w = 90;
  const max = Math.max(1, a, b);
  const la = Math.round((w * a) / max);
  const lb = Math.round((w * b) / max);
  const debut = 46;
  px(g, cx - debut - w, y + 1, w, 5, '#1a2148');
  px(g, cx + debut, y + 1, w, 5, '#1a2148');
  px(g, cx - debut - la, y + 1, la, 5, EQUIPES[moi].maillot);
  px(g, cx + debut, y + 1, lb, 5, EQUIPES[moi === 0 ? 1 : 0].maillot);
  texte(g, nom, cx, y, C.blanc, 1, 'c');
  texte(g, a, cx - debut - w - 4, y, C.blanc, 1, 'd');
  texte(g, b, cx + debut + w + 4, y, C.blanc, 1, 'g');
}

/**
 * Premier écran, par-dessus le menu : un seul geste (clic, appui, touche)
 * suffit à passer en plein écran, avant que le joueur touche un vrai bouton.
 */
export function dessineDemarrage(v: Vue, t: number): void {
  const { g, W, H } = v;
  voile(g, W, H, 0.82);
  const cx = Math.round(W / 2);
  const cy = Math.round(H / 2);
  texte(g, 'APPUYEZ POUR COMMENCER', cx, cy - 5, Math.sin(t * 5) > 0 ? C.or : C.blanc, 2, 'c');
}

/** En portrait : un téléphone qui tourne, pour inviter à passer en paysage. */
export function dessinePortrait(v: Vue, t: number): void {
  const { g, W, H } = v;
  g.fillStyle = C.nuit;
  g.fillRect(0, 0, W, H);
  const cx = Math.round(W / 2);
  const cy = Math.round(H / 2);
  const a = ((Math.sin(t * 2) * 0.5 + 0.5) * Math.PI) / 2;
  g.save();
  g.translate(cx, cy - 30);
  g.rotate(-a);
  g.fillStyle = C.contour;
  g.fillRect(-15, -26, 30, 52);
  g.fillStyle = '#b6c2e0';
  g.fillRect(-14, -25, 28, 50);
  g.fillStyle = '#2459ad';
  g.fillRect(-12, -21, 24, 40);
  g.fillStyle = '#eef3ff';
  g.fillRect(-12, -1, 24, 1);
  g.fillStyle = '#c9cfe0';
  g.fillRect(-1, -21, 2, 40);
  g.restore();
  texte(g, 'TOURNEZ', cx, cy + 20, C.blanc, 2, 'c');
  texte(g, 'VOTRE TELEPHONE', cx, cy + 40, C.or, 1, 'c');
  texte(g, 'LE MATCH SE JOUE', cx, cy + 58, C.gris, 1, 'c');
  texte(g, 'EN PAYSAGE', cx, cy + 68, C.gris, 1, 'c');
}
