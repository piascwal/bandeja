import { vibre, type MoteurSon } from '@audio/son';
import type { Evenement, Partie } from '@core/types';
import type { Effets } from '@render/effets';
import { NOMS_SUPER } from '@core/super-coup';
import { C, COULEURS_SUPER, EQUIPES, NOMS_COUPS } from '@render/palette';
import { COULEURS_QUALITE } from '@core/qualite';
import type { Projection } from '@render/projection';

/** Hauteur (m) des bulles de texte au-dessus du joueur qui frappe. */
const HAUT_BULLE = 2.6;
/** Raisons de point annoncées comme exploits : la foule explose. */
const exploit = (raison: string) => raison.startsWith('POR') || NOMS_SUPER.some((n) => n && n === raison);

/** La variante du super coup en vol (0 : aucun) : elle décide des effets de ses impacts. */
let superEnCours = 0;
/** Le dernier impact à l'écran : c'est là que la fin spectaculaire du super coup se joue. */
let dernierImpact: [number, number, number] = [0, 0, 0];

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** Les effets d'un impact de super coup sur le sol : cratère, débris, écran qui tremble ; la scène finale s'ouvre. */
function impactSuper(
  variante: number,
  ev: Extract<Evenement, { type: 'impact' }>,
  sx: number,
  sy: number,
  cap: number,
  fx: Effets,
  son: MoteurSon,
  temps: number,
): void {
  const c = COULEURS_SUPER[variante] ?? C.or;
  dernierImpact = [sx, sy, cap];
  if (ev.surface === 'sol') {
    // toujours le sol d'abord : la balle y tape, puis elle part (la scène finale s'ouvre sur ce choc)
    if (!fx.finale.declenchee) fx.finale.declenche(variante, sx, sy, cap);
    fx.abime(ev.x, ev.y, variante, temps);
    fx.debris(sx, sy);
    fx.etincelles(sx, sy, 50, c, 170);
    fx.poussiere(sx, sy, 30, '#ffb36a');
    fx.secousse = 12;
    fx.flash = 0.8;
  }
}

/**
 * Le cap pris par la balle après son rebond, vu de l'écran : de -1 (à gauche) à 1 (à droite).
 * C'est la direction de sa vitesse horizontale (sa norme ne compte pas : le rebond d'un super
 * coup l'écrase), projetée sur la piste de cet écran.
 */
function capApresRebond(jeu: Partie, ev: { x: number; y: number }, K: Projection): number {
  const { vx, vy } = jeu.balle;
  const n = Math.hypot(vx, vy);
  if (n < 0.5) return 0;
  const [x0, y0] = K.proj(ev.x, ev.y, 0);
  const [x1, y1] = K.proj(ev.x + vx / n, ev.y + vy / n, 0);
  return (x1 - x0) / Math.max(1e-6, Math.hypot(x1 - x0, y1 - y0));
}

/**
 * Joue les effets de bord des évènements émis par la simulation : sons,
 * particules, annonces, vibrations. C'est le seul endroit où le jeu « fait du
 * bruit ».
 */
export function joueEvenements(
  jeu: Partie,
  evs: readonly Evenement[],
  fx: Effets,
  son: MoteurSon,
  K: Projection,
): void {
  const match = jeu.mode === 'match';
  const moi = jeu.humain?.eq ?? 0; // l'équipe de cet écran
  for (const ev of evs) {
    switch (ev.type) {
      case 'impact': {
        const [sx, sy] = K.proj(ev.x, ev.y, ev.z);
        if (superEnCours)
          impactSuper(superEnCours, ev, sx, sy, capApresRebond(jeu, ev, K), fx, son, jeu.temps);
        if (ev.surface === 'sol') {
          if (ev.force > 1) {
            son.sol();
            fx.poussiere(sx, sy, 3);
            fx.onde('sol', sx, sy, 6 + Math.min(10, ev.force * 0.7), '#dfe8ff', 0.35);
          }
        } else if (ev.surface === 'vitre') {
          son.vitre(Math.min(1, ev.force / 18));
          fx.etincelles(sx, sy, 6, '#dff4ff', 70);
          fx.onde('vitre', sx, sy, 5 + Math.min(12, ev.force * 0.8), '#bfe6ff', 0.4);
          if (ev.force > 14) fx.secousse = Math.max(fx.secousse, 1.5);
        } else if (ev.surface === 'grille') {
          son.grille();
          fx.etincelles(sx, sy, 5, '#8fa0bf', 50);
        } else {
          son.filet();
          fx.poussiere(sx, sy, 4, '#c9cfe0');
        }
        break;
      }
      case 'frappe': {
        const [sx, sy] = K.proj(ev.x, ev.y, HAUT_BULLE);
        const p = ev.puissance;
        // le point de contact : la balle, à l'instant du coup
        const [bx, by] = K.proj(jeu.balle.x, jeu.balle.y, jeu.balle.z);
        const couleurQ = COULEURS_QUALITE[ev.q] ?? C.blanc;
        superEnCours = ev.sv;
        if (ev.sv > 0) {
          // super coup : explosion de la couleur de sa variante, nom géant, tout l'écran vibre
          const c = COULEURS_SUPER[ev.sv] ?? C.or;
          son.superCoup(ev.sv);
          fx.secousse = 8;
          fx.flash = 0.5;
          fx.etincelles(sx, sy - 4, 50, c, 150);
          fx.etincelles(sx, sy - 4, 20, '#ffffff', 100);
          fx.onde('frappe', bx, by, 26, c, 0.35);
          fx.choc(bx, by, 1, 0.12);
          const s = jeu.joueurs.reduce((a, j) => (distance(j, ev) < distance(a, ev) ? j : a));
          fx.banniere = null;
          fx.depart = {
            variante: ev.sv,
            nom: NOMS_SUPER[ev.sv] ?? 'SUPER !',
            id: s.id,
            eq: s.eq,
            sens: sx < K.cx ? 1 : -1,
            t: 0,
          };
          if (ev.humain) vibre(90);
          break;
        }
        if (ev.coup === 'smash') {
          son.smash();
          fx.secousse = (2 + 2 * p) * (0.4 + 0.12 * ev.q);
          fx.flash = 0.15 * p;
          fx.onde('frappe', bx, by, 12 + 2 * ev.q, couleurQ, 0.28);
          fx.choc(bx, by, 0.3 + 0.12 * ev.q, 0.03 + 0.01 * ev.q);
          fx.etincelles(sx, sy - 4, 10 + Math.round(10 * p), couleurQ);
          if (ev.humain) vibre(45);
        } else {
          son.frappe(p);
          fx.onde('frappe', bx, by, 5 + 5 * p + (ev.q === 5 ? 4 : 0), couleurQ, 0.22);
          if (ev.humain && ev.q === 5) fx.choc(bx, by, 0.35, 0.045);
          if (ev.humain) vibre(p > 0.8 ? 25 : 12);
        }
        // le nom du coup, de la couleur de sa qualité : rouge très médiocre, vert parfait
        const nom = ev.portres ? 'PAR 3' : NOMS_COUPS[ev.coup];
        const plonge = jeu.joueurs.some((j) => j.plonge > 0 && Math.hypot(j.x - ev.x, j.y - ev.y) < 1);
        if (!plonge) fx.bulle(ev.q === 5 ? `${nom} !` : nom, sx, sy - 10, couleurQ, ev.humain && ev.q === 5);
        if (ev.q === 5) {
          son.parfait();
          fx.etincelles(sx, sy - 4, 14, COULEURS_QUALITE[5], 80);
        }
        break;
      }
      case 'service': {
        superEnCours = 0;
        son.frappe(0.4 + ev.jauge * 0.4);
        const [sx, sy] = K.proj(ev.x, ev.y, HAUT_BULLE);
        fx.bulle(ev.service === 'plat' ? 'PLAT' : 'COUPE', sx, sy - 10, C.blanc);
        if (ev.humain) vibre(15);
        break;
      }
      case 'jaugeLancee':
        son.clic();
        break;
      case 'point': {
        const sous = match ? (ev.gagnant === moi ? 'POINT POUR VOUS' : 'POINT ADVERSE') : null;
        if (superEnCours > 0 && match) {
          // super coup : la scène finale (ouverte au choc sur le sol) se joue d'abord, le bandeau vient à sa fin, avant le ralenti
          if (!fx.finale.declenchee)
            fx.finale.declenche(superEnCours, dernierImpact[0], dernierImpact[1], dernierImpact[2]);
          fx.differe(ev.raison, sous, EQUIPES[ev.gagnant].maillot);
          superEnCours = 0;
        } else fx.annonce(ev.raison, sous, EQUIPES[ev.gagnant].maillot, 1.6);
        son.point(match ? ev.gagnant === moi : true);
        son.ovation(exploit(ev.raison) ? 1 : 0.45);
        fx.excite = exploit(ev.raison) ? 1 : 0.5;
        if (match && ev.gagnant === moi) vibre(30);
        break;
      }
      case 'plongeon': {
        const [sx, sy] = K.proj(ev.x, ev.y, 0);
        son.glisse();
        fx.poussiere(sx, sy, 14, '#cfe0ff');
        fx.onde('sol', sx, sy, 16, '#ffffff', 0.35);
        fx.bulle('PLONGEON !', sx, sy - 44, C.blanc);
        break;
      }
      case 'parade': {
        if (ev.ok) {
          // super coup arrêté : plus de scène finale
          superEnCours = 0;
          son.parfait();
          fx.flash = 0.5;
          fx.secousse = 6;
          fx.annonce('PARE !', 'SUPER COUP ARRETE', COULEURS_QUALITE[5] ?? C.blanc, 1.2);
        } else fx.annonce('RATE', null, C.or, 0.8); // le super coup suit sa route : sa scène finale aura lieu
        break;
      }
      case 'faute':
        fx.annonce('FAUTE', `${ev.raison} - 2E BALLE`, C.or, 1.2);
        son.point(false);
        break;
      case 'let':
        fx.annonce('LET', 'BALLE A REJOUER', C.blanc, 1.2);
        break;
      case 'jeu':
        fx.annonce(
          `JEU ${match ? EQUIPES[ev.gagnant].nom : ''}`,
          `${ev.jeux[0]} - ${ev.jeux[1]}`,
          EQUIPES[ev.gagnant].maillot,
          1.6,
        );
        break;
      case 'pointEnOr':
        fx.annonce('POINT EN OR', 'QUI LE PREND GAGNE LE JEU', C.or, 1.6);
        break;
      case 'finMatch':
        if (ev.gagnant === moi) {
          son.ovation(1);
          fx.confettis(K.cx, K.yF, moi);
        }
        break;
    }
  }
}
