import { EQUIPES, PEAUX } from './palette';
import { canvas } from './primitives';
import type { Projection } from './projection';

/** Pas (px) entre deux rangs et entre deux sièges. */
const RANG = 7;
const SIEGE = 5;
/** Une allée d'escaliers tous les tant de pixels, large de tant. */
const ALLEE = 84;
const LARGEUR_ALLEE = 7;

interface Spectateur {
  x: number;
  y: number;
  habit: string;
  peau: string;
  cheveux: string;
  /** 0 → 1 : les plus vifs se lèvent et brandissent quelque chose */
  entrain: number;
}

const hasard = <T>(t: readonly T[]): T => t[Math.floor(Math.random() * t.length)]!;

/** Les gradins se remplissent de supporters : les bleus de votre côté (à droite), les rouges en face. */
function remplit(K: Projection, W: number): Spectateur[] {
  const neutres = ['#c9cfe0', '#e2b04a', '#5b6b8c', '#3b3f5c', '#7a5a8c'];
  const gens: Spectateur[] = [];
  for (let y = 0, r = 0; y < K.yF; y += RANG, r++) {
    for (let x = (r & 1) * 2; x < W; x += SIEGE) {
      if ((x + 20) % ALLEE < LARGEUR_ALLEE || Math.random() < 0.1) continue;
      const eq = Math.random() < 0.15 + 0.7 * (x / W) ? 0 : 1;
      const E = EQUIPES[eq];
      gens.push({
        x,
        y,
        habit: Math.random() < 0.45 ? hasard([E.maillot, E.fonce]) : hasard(neutres),
        peau: hasard(PEAUX),
        cheveux: hasard(['#1c1a22', '#3a2618', '#6b4426', '#c9a050']),
        entrain: Math.random(),
      });
    }
  }
  return gens;
}

function dessineSpectateur(x: CanvasRenderingContext2D, p: Spectateur, debout: boolean): void {
  const y = p.y + (debout && p.entrain > 0.3 ? -2 : 0);
  x.fillStyle = p.habit;
  x.fillRect(p.x, y + 3, 4, 4);
  x.fillStyle = p.peau;
  x.fillRect(p.x + 1, y + 1, 2, 2);
  if (debout && p.entrain > 0.65) {
    x.fillRect(p.x - 1, y, 1, 4);
    x.fillRect(p.x + 4, y, 1, 4);
  }
  x.fillStyle = p.cheveux;
  x.fillRect(p.x + 1, y, 2, 1);
  if (debout && p.entrain > 0.93) {
    // un drapeau
    x.fillStyle = p.habit;
    x.fillRect(p.x + 4, y - 5, 6, 4);
    x.fillStyle = '#ffffff';
    x.fillRect(p.x + 4, y - 3, 6, 1);
  }
}

/** Les faisceaux des projecteurs, tombant en biais sur la piste. */
function faisceaux(x: CanvasRenderingContext2D, K: Projection, W: number): void {
  for (const p of [0.1, 0.36, 0.64, 0.9]) {
    const sx = Math.round(W * p);
    const vers = (0.5 - p) * 0.5;
    for (let y = 6; y < K.yF; y++) {
      const l = 6 + (y - 6) * 0.45;
      x.fillStyle = `rgba(255,246,208,${0.1 * (1 - y / (K.yF * 1.15))})`;
      x.fillRect(Math.round(sx - l + (y - 6) * vers), y, Math.round(2 * l), 1);
    }
    x.fillStyle = '#3a4160';
    x.fillRect(sx - 6, 2, 13, 4);
    x.fillStyle = '#fff6d0';
    x.fillRect(sx - 5, 3, 11, 2);
  }
}

/** La tribune, en deux images : assise et debout (voir `foule.ts`, qui les mélange). */
export function construitFoule(K: Projection, W: number, H: number): [HTMLCanvasElement, HTMLCanvasElement] {
  const gens = remplit(K, W);
  const images = [false, true].map((debout) => {
    const [c, x] = canvas(W, H);
    x.fillStyle = '#0d1126';
    x.fillRect(0, 0, W, H);
    for (let y = 0; y < K.yF; y += RANG) {
      x.fillStyle = '#1a2146';
      x.fillRect(0, y + RANG - 1, W, 1);
      // les marches claires des allées
      x.fillStyle = '#2a3260';
      for (let a = -20; a < W; a += ALLEE) x.fillRect(a, y + 2, LARGEUR_ALLEE - 1, 1);
    }
    for (const p of gens) dessineSpectateur(x, p, debout);
    // le haut de la tribune se perd dans le noir : le regard descend vers la piste
    for (let y = 0; y < K.yF; y++) {
      x.fillStyle = `rgba(6,8,22,${0.78 - 0.4 * (y / K.yF)})`;
      x.fillRect(0, y, W, 1);
    }
    faisceaux(x, K, W);
    return c;
  });
  return [images[0]!, images[1]!];
}
