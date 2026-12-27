import { clamp } from './aleatoire';
import { BONUS_HUMAIN, LARG, LONG, MIL, VMAX } from './constants';
import { frappable } from './coups';
import { avancePlongeon } from './plongeon';
import { dir } from './terrain';
import type { Joueur, Partie, Point2 } from './types';

/** Un humain qui arme son coup ne bouge presque plus : il se place d'abord, puis arme, et le joystick sert à diriger le coup. */
const FREIN_ARME = 0.12;
/** Dans la zone de frappe (balle presque à portée), il est quasi figé : seule compte la direction visée. */
const FREIN_ZONE = 0.35;
const ZONE_FRAPPE = 1.8;
const ECART_MIN = 0.7;
/** Distance minimale au filet (m) : le dessin du joueur ne le dépasse pas. */
const ECART_FILET = 0.8;
/** Joystick au repos en dessous de cette inclinaison : le joueur est guidé vers la balle. */
const REPOS = 0.2;

/** Vitesse pour rejoindre un point, qui ralentit à l'approche. */
function versPoint(s: Joueur, p: Point2, vmax: number): [number, number] {
  const dx = p.x - s.x;
  const dy = p.y - s.y;
  const d = Math.hypot(dx, dy);
  if (d <= 0.05) return [0, 0];
  const v = Math.min(vmax, d * 6);
  return [(dx / d) * v, (dy / d) * v];
}

/** Le point où il doit être pour frapper, s'il est celui qui va jouer la balle. */
function pointDeFrappe(jeu: Partie, s: Joueur): Point2 | null {
  if (!jeu.aide || jeu.phase !== 'jeu' || jeu.balle.camp !== s.eq) return null;
  const plan = jeu.plan[s.eq];
  // la balle va rebondir sur une vitre : le joueur anticipe lui-même (se rapprocher du filet...), on ne le guide pas
  return plan && plan.s === s && !plan.vitre ? { x: plan.x - dir(s.eq) * 0.3, y: plan.y } : null;
}

/** Un pas de déplacement : à terre après un plongeon, le joueur glisse ; sinon il court. */
export function bouge(jeu: Partie, s: Joueur, dt: number): void {
  if (s.plonge > 0) avancePlongeon(s, dt);
  else court(jeu, s, dt);
  s.swing = Math.max(0, s.swing - dt / 0.32);
  // le saut retombe
  s.saut = Math.max(0, s.saut - 9 * dt);
  s.tourne = Math.max(0, s.tourne - dt);
  s.cd -= dt;
}

function court(jeu: Partie, s: Joueur, dt: number): void {
  let dvx = 0;
  let dvy = 0;
  const vmax = VMAX * (s.humain ? BONUS_HUMAIN : s.niv.vit);
  const but = s.humain && jeu.phase !== 'service' ? pointDeFrappe(jeu, s) : null;
  if (s.humain && jeu.phase !== 'service') {
    const arme = s.intent !== null && s.intent.t > 0.05;
    const k = arme ? FREIN_ARME * (frappable(jeu, s, ZONE_FRAPPE) ? FREIN_ZONE : 1) : 1;
    dvx = s.ex * vmax * k;
    dvy = s.ey * vmax * k;
    if (but) {
      // le joueur qui va jouer la balle y est conduit ; le joystick ne décale qu'un peu (et sert à viser)
      const [gx, gy] = versPoint(s, but, vmax);
      const tenu = Math.hypot(s.ex, s.ey) >= REPOS;
      dvx = gx * (tenu ? 0.8 : 1) + (tenu ? dvx * 0.45 : 0);
      dvy = gy * (tenu ? 0.8 : 1) + (tenu ? dvy * 0.45 : 0);
    }
  } else {
    const [gx, gy] = versPoint(s, s.cible, vmax * (jeu.phase === 'service' ? 1.6 : 1));
    dvx = gx;
    dvy = gy;
  }
  const f = Math.min(1, dt * 12);
  s.vx += (dvx - s.vx) * f;
  s.vy += (dvy - s.vy) * f;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  // le sprite a de la largeur : on ne le laisse pas déborder sur le filet
  if (s.eq === 0) s.x = clamp(s.x, 0.25, MIL - ECART_FILET);
  else s.x = clamp(s.x, MIL + ECART_FILET, LONG - 0.25);
  s.y = clamp(s.y, 0.25, LARG - 0.25);
  s.pas += Math.hypot(s.vx, s.vy) * dt;
}

/** Deux partenaires ne se marchent pas dessus. */
export function separe(jeu: Partie): void {
  const js = jeu.joueurs;
  for (let i = 0; i < js.length; i++) {
    for (let j = i + 1; j < js.length; j++) {
      const a = js[i]!;
      const b = js[j]!;
      if (a.eq !== b.eq) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < ECART_MIN && d > 0.001) {
        const k = (ECART_MIN - d) / 2 / d;
        a.x -= dx * k;
        a.y -= dy * k;
        b.x += dx * k;
        b.y += dy * k;
      }
    }
  }
}
