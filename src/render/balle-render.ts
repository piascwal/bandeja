import { clamp } from '@core/aleatoire';
import { LARG } from '@core/constants';
import { accelerationEchange } from '@core/coups';
import type { Partie } from '@core/types';
import { ruban, sprite } from './balle-dessin';
import { TRAINEES } from './palette';
import { disque, px } from './primitives';
import type { Vue } from './vue';

/** Les sept super coups : couleurs de la traînée (queue, milieu, tête), épaisseur et couleur du halo. */
const STYLES_SUPER: Record<number, { couleurs: [string, string, string]; taille: number; halo: string }> = {
  1: { couleurs: ['#c81e0a', '#ff6a1f', '#fff2b0'], taille: 6, halo: '#ff6a2a' }, // météore : boule de feu
  2: { couleurs: ['#5a0800', '#ff3b12', '#ffd27a'], taille: 6, halo: '#ff3b12' }, // volcan : lave
  3: { couleurs: ['#2a2fb0', '#9ab8ff', '#ffffff'], taille: 5, halo: '#9ab8ff' }, // orbite : feu bleu pâle
  4: { couleurs: ['#8a6a10', '#ffd27a', '#ffffff'], taille: 6, halo: '#ffd27a' }, // Pise : feu doré
  5: { couleurs: ['#7a3a08', '#ff9a3a', '#fff2b0'], taille: 6, halo: '#ff9a3a' }, // Sphinx : feu de sable
  6: { couleurs: ['#1a4a7a', '#8fe0ff', '#ffffff'], taille: 6, halo: '#8fe0ff' }, // Titanic : feu de glace
  7: { couleurs: ['#0a1a8a', '#4aa8ff', '#e0f4ff'], taille: 5, halo: '#4aa8ff' }, // erreur 404 : feu électrique
};

/**
 * La traînée d'un super coup : une longue queue de feu (large couche sombre,
 * cœur vif, étincelles qui s'échappent).
 */
function traineeSuper(v: Vue, jeu: Partie, variante: number): void {
  const style = STYLES_SUPER[variante]!;
  const { g, K } = v;
  const b = jeu.balle;
  const n = b.trace.length;
  b.trace.forEach(([mx, my, mz], i) => {
    const [px0, py0] = K.proj(mx, my, mz);
    const t = (i + 1) / n;
    const tx = px0;
    const ty = py0 + Math.round(Math.sin(i * 1.3 + jeu.temps * 30) * 1.2);
    const c = t < 0.4 ? style.couleurs[0] : t < 0.8 ? style.couleurs[1] : style.couleurs[2];
    const taille = Math.max(2, Math.round(style.taille * (0.35 + 0.65 * t)));
    // couche large et sombre, puis le cœur de la flamme
    g.globalAlpha = 0.3 * t;
    px(g, tx - taille, ty - taille, taille * 2, taille * 2, style.couleurs[0]);
    g.globalAlpha = 0.45 + 0.5 * t;
    px(g, tx - taille / 2, ty - taille / 2, taille, taille, c);
    // étincelles qui s'échappent de la flamme
    if (i % 2 === 0) {
      g.globalAlpha = 1 - t;
      px(g, tx + Math.round(bruitVisuel(i, jeu.temps) * 2), ty - 2 - (i % 4), 1, 1, '#ffffff');
    }
  });
  g.globalAlpha = 1;
}

/** La balle et sa traînée : violette qui ondule pour la víbora, plateau doré pour la bandeja, feu quand elle accélère. */
export function dessineBalle(v: Vue, jeu: Partie): void {
  const { g, K } = v;
  const b = jeu.balle;
  // le volcan a perforé le court : la balle est sous terre
  if (b.super === 2 && b.dehors) return;
  const [sx, sy] = K.proj(b.x, b.y, b.z);
  const vit = Math.hypot(b.vx, b.vy, b.vz);
  const special = b.coup ? TRAINEES[b.coup] : undefined;
  // la vitesse gagnée au fil de l'échange se voit : halo qui grandit et chauffe, traînée plus tôt
  const facteur = accelerationEchange(jeu.echange);
  const feu = Math.max(clamp((vit - 16) / 12, 0, 1), clamp((facteur - 1.15) / 0.6, 0, 1));
  const variante = b.super;
  if (variante > 0 && jeu.phase !== 'service') traineeSuper(v, jeu, variante);
  else if (jeu.phase !== 'service' && (vit > 9 || special || feu > 0)) traineeBalle(v, jeu, feu, special);
  const x = Math.round(sx);
  const y = Math.round(sy);
  if (facteur >= 1.2 && jeu.phase === 'jeu' && !variante) {
    const t = clamp((facteur - 1.2) / 0.7, 0, 1);
    g.globalAlpha = 0.3 + 0.3 * t;
    const r = 3 + Math.round(3 * t);
    disque(g, x, y, r + 1, t < 0.35 ? '#ffe27a' : t < 0.7 ? '#ff8a3c' : '#ff3b1f');
    g.globalAlpha = 1;
  }
  if (variante > 0 && jeu.phase !== 'service') {
    // halo qui bat, de la couleur du super coup
    const style = STYLES_SUPER[variante]!;
    g.globalAlpha = 0.35 + 0.25 * Math.sin(jeu.temps * 40);
    disque(g, x, y, 7, style.halo);
    disque(g, x, y, 5, '#ffffff');
    g.globalAlpha = 1;
  }
  sprite(g, x, y, jeu.temps * (jeu.phase === 'service' ? 4 : 22) * Math.sign(b.vx || 1));
  g.globalAlpha = 1;
}

/** La traînée d'une balle ordinaire : un ruban de la couleur du coup, qui chauffe avec la vitesse de l'échange. */
function traineeBalle(v: Vue, jeu: Partie, feu: number, special: string | undefined): void {
  const { g, K } = v;
  const b = jeu.balle;
  const pts = b.trace.map(([mx, my, mz], i): [number, number] => {
    const [tx, ty] = K.proj(mx, my, mz);
    // la víbora ondule
    return [tx, b.coup === 'vibora' ? ty + Math.sin(i * 1.7 + jeu.temps * 25) * 2 : ty];
  });
  const chaud = (t: number) => (t < 0.35 ? '#ff3b1f' : t < 0.75 ? '#ff8a3c' : '#ffe27a');
  const froid = special ?? '#eaffa0';
  if (feu > 0.3) ruban(g, pts, 5 + 3 * feu, 0.3, () => '#ff5a24');
  ruban(g, pts, 3 + feu, special ? 0.85 : 0.35 + 0.5 * feu, feu > 0 && !special ? chaud : () => froid);
  if (b.coup === 'bandeja') ruban(g, pts, 1, 0.9, () => '#fff2b0');
  if (feu <= 0.6) return;
  pts.forEach(([x, y], i) => {
    if (i % 3 === 0) px(g, x + Math.round(bruitVisuel(i, jeu.temps)), y - 3, 1, 1, '#fff2b0');
  });
}

/** Au-dessus de cette hauteur (m), un fil relie la balle à son ombre : on lit où elle retombe. */
const HAUT_FIL = 1.3;

/** L'ombre de la balle, d'autant plus large et nette qu'elle est basse, et son fil quand elle est haute. */
export function ombreBalle(v: Vue, jeu: Partie): void {
  const b = jeu.balle;
  if (b.dehors && b.z >= 6) return;
  ombre(v, b.x, b.y, b.z < 1 ? 3 : 2, clamp(0.6 - b.z * 0.07, 0.25, 0.6));
  if (b.z < HAUT_FIL || jeu.phase !== 'jeu') return;
  const [x, bas] = v.K.proj(b.x, clamp(b.y, 0, LARG), 0);
  const [, haut] = v.K.proj(b.x, b.y, b.z);
  for (let y = Math.round(bas) - 3; y > haut + 5; y -= 4) px(v.g, x, y, 1, 2, 'rgba(255,255,255,0.3)');
}

/** Petit décalage vif et reproductible pour les étincelles de la traînée. */
const bruitVisuel = (i: number, t: number): number => Math.sin(i * 12.9 + Math.floor(t * 30) * 7.1) * 2;

/** Ombre portée au sol, aplatie par la perspective. */
export function ombre(v: Vue, x: number, y: number, rx: number, a: number): void {
  const [sx, sy] = v.K.proj(x, clamp(y, 0, LARG), 0);
  v.g.fillStyle = `rgba(4,10,40,${a})`;
  v.g.fillRect(Math.round(sx - rx), Math.round(sy), rx * 2 + 1, 1);
  v.g.fillRect(Math.round(sx - rx + 1), Math.round(sy) - 1, rx * 2 - 1, 3);
}
