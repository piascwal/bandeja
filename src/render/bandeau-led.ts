import { accelerationEchange } from '@core/coups';
import type { Partie } from '@core/types';
import type { Effets } from './effets';
import { C, EQUIPES } from './palette';
import { largeurTexte, texte } from './police';
import { px } from './primitives';
import type { Vue } from './vue';

/** Le bandeau lumineux au pied de la vitre du fond : annonces du club, puis l'échange en cours et sa vitesse. */
const HAUT = 11;
const ANNONCES = 'BANDEJA !   -   PADEL ARCADE   -   VAMOS !   -   POR TRES   -   VIBORA   -   ';
/** À partir de ce nombre de coups, le bandeau compte l'échange. */
const DEBUT_ECHANGE = 3;

/** Couleur de l'échange : elle chauffe avec le nombre de coups. */
export function couleurEchange(n: number): string {
  if (n >= 18) return '#ff4a2a';
  if (n >= 12) return '#ff8a3c';
  if (n >= 6) return C.or;
  return '#8fe0ff';
}

function defile(g: CanvasRenderingContext2D, x: number, w: number, y: number, t: number): void {
  const lt = largeurTexte(ANNONCES) + 1;
  for (let ox = x - (Math.floor(t * 16) % lt); ox < x + w; ox += lt)
    texte(g, ANNONCES, ox, y, '#4f6fd0', 1, 'g', null);
}

export function dessineBandeau(v: Vue, jeu: Partie, effets: Effets): void {
  const { g, K } = v;
  const x = Math.round(K.cx - 10 * K.kF);
  const w = Math.round(20 * K.kF);
  const y = Math.round(K.yF) - HAUT;
  const echange = jeu.phase === 'jeu' && jeu.echange >= DEBUT_ECHANGE;
  const point = (jeu.phase === 'point' || jeu.phase === 'fin') && !jeu.rejoue;
  g.save();
  g.beginPath();
  g.rect(x, y, w, HAUT);
  g.clip();
  px(g, x, y, w, HAUT, '#0a0e22');
  let lueur = '#4f6fd0';
  if (point) {
    // l'équipe qui a marqué illumine le bandeau : des chevrons courent vers son camp
    const eq = EQUIPES[jeu.gagnant];
    lueur = eq.maillot;
    px(g, x, y, w, HAUT, eq.fonce);
    const sens = jeu.gagnant === 0 ? 1 : -1;
    const o = Math.floor(jeu.temps * 60);
    for (let i = -1; i < w / 16 + 1; i++) {
      const cx = x + i * 16 + ((((o * sens) % 16) + 16) % 16);
      for (let k = 0; k < HAUT; k++) {
        const d = sens * (k < HAUT / 2 ? k : HAUT - 1 - k);
        px(g, cx + d, y + k, 5, 1, eq.maillot);
      }
    }
  } else if (echange) {
    const c = couleurEchange(jeu.echange);
    lueur = c;
    const f = accelerationEchange(jeu.echange);
    // la vitesse remplit le bandeau depuis le filet, des deux côtés
    const plein = Math.round((w / 2) * Math.min(1, f - 1));
    g.globalAlpha = 0.3;
    px(g, K.cx - plein, y, plein * 2, HAUT, c);
    g.globalAlpha = 1;
    // le compte claque à chaque coup
    const frappe = effets.excite < 0.05 && jeu.joueurs.some((s) => s.swing > 0.75);
    const ct = frappe ? '#ffffff' : c;
    texte(g, `ECHANGE ${jeu.echange}`, x + w * 0.25, y + 2, ct, 1, 'c', null);
    texte(g, `VITESSE X${f.toFixed(1)}`, x + w * 0.75, y + 2, ct, 1, 'c', null);
  } else defile(g, x, w, y + 2, jeu.temps);
  // les barrettes de diodes : une ligne sombre entre les dalles
  for (let k = 0; k <= 10; k++) px(g, x + Math.round((w * k) / 10), y, 1, HAUT, 'rgba(7,9,20,0.7)');
  g.restore();
  px(g, x, y - 1, w, 1, '#3a4570');
  // sa lumière sur le gazon
  g.fillStyle = lueur;
  for (let k = 0; k < 4; k++) {
    g.globalAlpha = 0.22 - k * 0.05;
    g.fillRect(x - k, y + HAUT + k, w + 2 * k, 1);
  }
  g.globalAlpha = 1;
}
