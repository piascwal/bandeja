import { comete, FLAMMES } from './finale-balle';
import { espace } from './finale-ciel';
import { anneauChoc, explosion, gravats, traitsRadiaux } from './finale-feu';
import { geyser } from './finale-geyser';
import { bruit, clamp01, encre, garde, h, lisse, peint, relief, trame, tremble } from './finale-outils';
import { CHOC_S, type FinaleSuper } from './finale-super';
import { disque, px } from './primitives';
import type { Vue } from './vue';

/**
 * Le VOLCAN, en un seul plan continu pour qu'on suive le chemin de la balle :
 * 1. on recule depuis le court, posé en haut de la Terre vue en coupe (croûte, manteau, noyau) ;
 * 2. la balle descend tout droit vers le centre en creusant un tunnel, la lave s'accroche à elle ;
 * 3. passé le centre, la Terre tourne d'un demi-tour : la balle remonte vers l'autre côté, où est le volcan ;
 * 4. la caméra se colle à la balle qui fonce vers la surface, la lave dans son sillage ;
 * 5. elle sort du volcan dans une explosion, puis l'éruption : un geyser de lave, la balle à son sommet.
 */
const RECUL_FIN = 0.9;
const DEPART = 0.82;
const TOUR_DEBUT = 1.3;
const TOUR_FIN = 1.7;
const POURSUITE = 1.7;
const ARRIVEE = 2.3;
const DEBUT_GEYSER = 2.5;

/** Où en est la balle sur le diamètre (0 : le court, 1 : le volcan) : elle descend, puis fonce vers la sortie. */
const avancee = (t: number): number =>
  t < POURSUITE
    ? 0.75 * lisse((t - DEPART) / (POURSUITE - DEPART))
    : 0.75 + 0.25 * clamp01((t - POURSUITE) / (ARRIVEE - POURSUITE));

export function volcan(v: Vue, f: FinaleSuper): void {
  if (f.t < DEBUT_GEYSER) coupe(v, f);
  else geyser(v, f, DEBUT_GEYSER);
}

/** Les roches de la Terre en coupe, du bord vers le centre : [rayon relatif, teintes sombre → claire]. */
const COUCHES: readonly [number, readonly number[]][] = (
  [
    [1, ['#2a6a34', '#3e9a4a', '#6cc85a']],
    [0.975, ['#3a2a22', '#5a4030', '#7a5a40']],
    [0.87, ['#5a1e16', '#7c2a18', '#a03c18']],
    [0.66, ['#a03010', '#d04a14', '#f06a1a']],
    [0.43, ['#e07014', '#ffa028', '#ffc850']],
    [0.2, ['#ffd860', '#fff2b0', '#ffffff']],
  ] as [number, string[]][]
).map(([r, c]) => [r, c.map(encre)]);
const MER = ['#16429c', '#2a68d0'].map(encre);

/** La Terre en coupe, peinte au double de sa taille (la caméra s'en approche beaucoup). */
function terre(R: number): HTMLCanvasElement {
  return garde(`coupe:${R}`, () =>
    peint(R * 2 + 1, R * 2 + 1, (i, j) => {
      const x = (i - R) / R;
      const y = (j - R) / R;
      const d = Math.hypot(x, y);
      if (d > 1) return 0;
      const a = Math.atan2(y, x) / (Math.PI * 2) + 0.5;
      // les couches ondulent, la matière tourne en volutes près du noyau
      const onde = (relief(a * 24, d * 3, 24) - 0.5) * (d > 0.9 ? 0.02 : 0.07);
      const matiere = relief(a * 36 + d * 9 * (1 - d), d * 15, 36);
      const teinte = matiere * 1.5 + trame(i, j) * 0.9 - 0.35;
      if (d > 0.975 && bruit(a * 9, 2, 9) > 0.45 && Math.abs(a - 0.25) > 0.05 && Math.abs(a - 0.75) > 0.05)
        return MER[teinte > 0.7 ? 1 : 0]!;
      let n = 0;
      while (n < COUCHES.length - 1 && d + onde < COUCHES[n + 1]![0]) n++;
      const c = COUCHES[n]![1];
      return c[Math.max(0, Math.min(2, Math.floor(teinte * 2)))]!;
    }),
  );
}

/** Dans la croûte : un squelette de dinosaure et un coffre, pour qui a l'œil. */
function fossiles(g: CanvasRenderingContext2D, R: number): void {
  g.save();
  g.rotate(0.3);
  g.translate(0, -R * 0.925);
  g.fillStyle = '#e8dcc0';
  for (let i = 0; i < 9; i++) g.fillRect(i * 1.2 - 5, Math.sin(i * 0.5) * 1.2, 1, 1);
  for (let i = 2; i < 6; i++) g.fillRect(i * 1.2 - 5, 1, 0.5, 2.2);
  g.fillRect(6, -1.5, 2.6, 1.6);
  g.restore();
}

/** La Terre en coupe : le court en haut, le volcan en bas ; la balle la traverse, la Terre se retourne, on la suit. */
function coupe(v: Vue, f: FinaleSuper): void {
  const { g, W, H } = v;
  const t = f.t;
  espace(g, W, H, t, t * 14);
  const cx = W / 2;
  const cy = H / 2 + 4;
  const R = Math.round(H * 0.4);
  const tour = Math.PI * lisse((t - TOUR_DEBUT) / (TOUR_FIN - TOUR_DEBUT));
  const s = avancee(t);
  const yb = -R + 2 * R * s;
  // la balle à l'écran (la Terre a tourné de `tour`)
  const bxE = cx - Math.sin(tour) * yb;
  const byE = cy + Math.cos(tour) * yb;
  // la caméra : on recule depuis le court ; pendant la poursuite on se colle à la balle ; à la sortie, au cratère
  const poursuite = lisse((t - POURSUITE) / 0.2);
  const recul = t < RECUL_FIN;
  const zoom = recul ? 7 - 6 * lisse((t - CHOC_S) / (RECUL_FIN - CHOC_S)) : 1 + 3.2 * poursuite;
  const ancreX = recul ? cx : bxE;
  const ancreY = recul ? cy - R : byE;
  const cibleY = recul
    ? cy - R + (H * 0.3 - cy + R) * (1 - lisse((t - CHOC_S) / (RECUL_FIN - CHOC_S)))
    : byE + (H * 0.62 - byE) * poursuite;
  const age = t - ARRIVEE;
  const [sx, sy] = tremble(t, t > POURSUITE ? (age > 0 ? 9 : 2.5 * poursuite) : 1);
  g.save();
  g.translate(Math.round(ancreX + sx), Math.round(cibleY + sy));
  g.scale(zoom, zoom);
  g.translate(cx - ancreX, cy - ancreY);
  g.rotate(tour);
  globeCoupe(g, R, t, age);
  // le tunnel creusé par la balle : sombre dans la croûte, incandescent plus bas
  for (let y = -R; y < yb; y += 1) {
    const r = Math.abs(y) / R;
    const l = 1.6 + 0.7 * Math.sin(y * 0.9 + t * 20);
    g.fillStyle = r > 0.87 ? '#1a0e0a' : r > 0.43 ? '#ffb43a' : '#ffffff';
    g.fillRect(-l, y, l * 2, 1.2);
  }
  if (s > 0 && s < 1) {
    // elle repousse la roche : un bourrelet de lave devant elle
    const r = 3.4 + 1.5 * clamp01((s - 0.4) / 0.25);
    g.fillStyle = '#fff2b0';
    g.beginPath();
    g.arc(0, yb, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  // la balle et sa traînée, à l'échelle de l'écran : elle reste lisible à tous les zooms
  const surEcran = (q: number): [number, number] => {
    const y = -R + 2 * R * Math.max(0, avancee(t - q));
    const X = cx - Math.sin(tour) * y - ancreX;
    const Y = cy + Math.cos(tour) * y - ancreY;
    return [ancreX + sx + X * zoom, cibleY + sy + Y * zoom];
  };
  if (s < 1 && t > DEPART - 0.1) comete(g, surEcran, 3.5 + 4.5 * poursuite, t, FLAMMES[2]!, 0.22);
  if (t > POURSUITE && age < 0) traitsRadiaux(g, W, H, W / 2, H * 0.62, t, poursuite, '#ffd27a');
  if (age >= 0) sortie(g, W, H, age, zoom, t);
}

function globeCoupe(g: CanvasRenderingContext2D, R: number, t: number, age: number): void {
  g.globalAlpha = 0.3;
  g.fillStyle = '#5fa0ff';
  g.beginPath();
  g.arc(0, 0, R + 5, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  g.drawImage(terre(R * 2), -R, -R, R * 2, R * 2);
  // le noyau bat comme un cœur, des bulles de magma remontent
  const bat = Math.max(0, Math.sin(t * 11)) ** 3;
  g.globalAlpha = 0.5 + 0.5 * bat;
  disque(g, 0, 0, Math.round(R * (0.11 + 0.05 * bat)), '#ffffff');
  for (let i = 0; i < 16; i++) {
    const vie = (t * 0.7 + h(i + 20)) % 1;
    const a = h(i) * Math.PI * 2 + vie * 0.5;
    const d = R * (0.25 + 0.55 * vie);
    g.globalAlpha = 1 - vie;
    disque(g, Math.cos(a) * d, Math.sin(a) * d, 1, vie < 0.5 ? '#fff2b0' : '#ffb04a');
  }
  g.globalAlpha = 1;
  fossiles(g, R);
  // le court, en haut, entre ses gradins
  px(g, -13, -R - 5, 4, 6, '#5a4a6a');
  px(g, 9, -R - 5, 4, 6, '#5a4a6a');
  px(g, -9, -R - 2, 18, 3, '#2a6be0');
  px(g, -9, -R - 2, 18, 1, '#ffffff');
  px(g, 0, -R - 5, 1, 4, '#ffffff');
  // le volcan, en bas, sa cheminée déjà rouge
  const chaud = clamp01((t - 1.7) / 0.5);
  for (let i = 0; i < 16; i++) {
    const l = 17 - i * 0.85;
    px(g, -l, R - 3 + i, Math.round(l * 2), 1, i % 3 ? '#4a3230' : '#5c4038');
    px(g, l - 4, R - 3 + i, 4, 1, '#2e2024');
    g.globalAlpha = chaud;
    px(g, -1 - (i > 11 ? 1 : 0), R - 3 + i, i > 11 ? 5 : 3, 1, i % 4 ? '#ff6a1a' : '#ffd27a');
    g.globalAlpha = 1;
  }
  if (age < 0)
    for (let i = 0; i < 5; i++)
      disque(g, Math.sin(t * 3 + i) * 2 + i, R + 15 + i * 3, 2 + (i >> 1), i % 2 ? '#5a4a58' : '#7a6a78');
}

/** La sortie : la montagne explose, la balle jaillit vers nous. */
function sortie(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  age: number,
  zoom: number,
  t: number,
): void {
  const x = W / 2;
  const y = H * 0.62 - 13 * zoom;
  anneauChoc(g, x, y, age * 1300, 0.6, age / 0.22, '#ffffff', 8);
  anneauChoc(g, x, y, age * 800, 0.6, age / 0.24, '#ffc83a', 7);
  explosion(g, x, y, age + 0.06, 70, 0.6, 9);
  gravats(g, x, y, age, {
    n: 60,
    v: 700,
    g0: 500,
    c: ['#ffc83a', '#5a4038', '#ff8a1a', '#2e2024'],
    taille: 6,
  });
  comete(g, (q) => [x, y - Math.max(0, age - q) * 700], 9, t, FLAMMES[2]!, 0.12);
  // le blanc monte, et la scène suivante en sort
  g.globalAlpha = clamp01((age - 0.08) / 0.12);
  px(g, 0, 0, W, H, '#fffbe0');
  g.globalAlpha = 1;
}
