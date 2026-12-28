import { bruit, clamp01, encre, freine, garde, h, melangeHex, peint, trame } from './finale-outils';
import { px } from './primitives';

/** Le feu, la fumée et les chocs des scènes de super coup : chaque image est peinte pixel par pixel, puis gardée. */
export const BRAISE = ['#ffffff', '#fff2b0', '#ffc83a', '#ff8a1a', '#d8401a', '#7a2a26', '#3a2830'] as const;

/** Le nombre de dessins d'une explosion : peu, comme une vraie animation de sprites. */
const IMAGES_FEU = 16;

/** Une matière bouillonnante (0 → 1) : des bosses serrées, séparées par des plis sombres. */
function bouillon(x: number, y: number): number {
  const pli = (a: number) => 1 - Math.abs(a * 2 - 1);
  return (
    pli(bruit(x, y)) * 0.55 + pli(bruit(x * 2.1 + 9, y * 2.1 + 4)) * 0.3 + bruit(x * 4.3, y * 4.3 + 7) * 0.15
  );
}

/**
 * Un dessin d'explosion, peint pixel par pixel : le feu bouillonne, se troue par les bords, et ce qui reste vire à
 * la fumée, éclairée du haut à gauche. `k` : son âge (0 → 1).
 */
function peintFeu(r: number, k: number, graine: number, c: readonly number[]): HTMLCanvasElement {
  const demi = Math.ceil(r * 1.75);
  const ouvert = 0.35 + 1.05 * freine(k * 1.7);
  const mange = Math.max(0, k - 0.3) * 1.5;
  const pas = r * 0.42;
  const matiere = (x: number, y: number) => bouillon(x / pas + graine, y / pas + k * 2.6 + graine * 3);
  return peint(demi * 2, demi * 2, (i, j) => {
    const x = i - demi;
    const y = j - demi;
    const d = Math.hypot(x, y * 1.12) / (r * ouvert);
    if (d > 1.5) return 0;
    const m = matiere(x, y);
    const plein = 1.02 - d * d * 0.8 + (m - 0.55) * 1.5 - mange;
    if (plein < 0.05) return 0;
    const lumiere = (m - matiere(x + 2, y + 3)) * 2.4 * clamp01(k * 2);
    const froid =
      k * 0.82 + (1 - clamp01(plein)) * 0.42 - lumiere * (0.3 + k * 0.4) + (trame(i, j) - 0.5) * 0.12;
    return c[Math.max(0, Math.min(c.length - 1, Math.round(froid * (c.length - 1))))]!;
  });
}

/** Une explosion : un cœur qui éclate, des foyers qui s'allument autour l'un après l'autre, et la fumée qui monte. */
export function explosion(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  age: number,
  r: number,
  duree = 0.9,
  graine = 0,
  teintes: readonly string[] = BRAISE,
): void {
  if (age < 0 || age > duree * 1.35) return;
  const cle = teintes.join();
  const encres = teintes.map(encre);
  for (let i = 4; i >= 0; i--) {
    const a = h(i + graine) * Math.PI * 2;
    const d = i === 0 ? 0 : r * (0.45 + 0.45 * h(i + graine + 40)) * freine(age / duree + 0.25);
    const retard = i === 0 ? 0 : (0.05 + h(i + graine + 80) * 0.22) * duree;
    const k = (age - retard) / (duree * (i === 0 ? 1.05 : 0.85));
    if (k < 0 || k >= 1) continue;
    const n = Math.floor(k * IMAGES_FEU);
    const rr = Math.max(3, Math.round(r * (i === 0 ? 0.95 : 0.5 + 0.15 * (i % 2))));
    const cv = garde(`feu:${rr}:${n}:${i % 3}:${cle}`, () =>
      peintFeu(rr, (n + 0.5) / IMAGES_FEU, (i % 3) * 7.3, encres),
    );
    const demi = cv.width / 2;
    g.drawImage(
      cv,
      Math.round(x + Math.cos(a) * d - demi),
      Math.round(y + Math.sin(a) * d * 0.7 - age * r * 0.4 - demi),
    );
  }
}

/** Un anneau de choc aplati (`plat`) qui s'ouvre et s'amincit en s'éteignant. */
export function anneauChoc(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  plat: number,
  k: number,
  c: string,
  epais = 4,
): void {
  if (k <= 0 || k >= 1 || r < 1) return;
  const e = Math.max(1, Math.round(epais * (1 - k)));
  g.fillStyle = c;
  g.globalAlpha = Math.min(1, (1 - k) * 1.6);
  const n = Math.ceil(r * 5);
  for (let i = 0; i < n; i++) {
    // en s'éteignant, l'anneau se rompt en tirets
    if (k > 0.55 && i % 9 < (k - 0.55) * 16) continue;
    const a = (i / n) * Math.PI * 2;
    g.fillRect(
      Math.round(x + Math.cos(a) * r),
      Math.round(y + Math.sin(a) * r * plat),
      e,
      Math.max(1, Math.round(e * (0.4 + plat * 0.6))),
    );
  }
  g.globalAlpha = 1;
}

/** Des morceaux projetés qui retombent (`g0` : la pesanteur, px/s²) et rebondissent sur le sol s'il y en a un. */
export function gravats(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  age: number,
  o: {
    n: number;
    v: number;
    g0: number;
    c: readonly string[];
    sol?: number;
    graine?: number;
    vie?: number;
    taille?: number;
  },
): void {
  if (age < 0) return;
  const graine = o.graine ?? 0;
  const vie = o.vie ?? 1.4;
  for (let i = 0; i < o.n; i++) {
    const a = -Math.PI / 2 + (h(i + graine + 300) - 0.5) * 2.7;
    const v = o.v * (0.3 + 0.7 * h(i + graine + 340));
    const tt = age * (0.8 + 0.4 * h(i + graine + 360));
    if (tt > vie) continue;
    let py = y + Math.sin(a) * v * tt + 0.5 * o.g0 * tt * tt;
    if (o.sol !== undefined && py > o.sol)
      py = o.sol - Math.abs(Math.sin(tt * 9 + i)) * 5 * clamp01(1 - tt / vie);
    const s = i % 5 === 0 ? (o.taille ?? 4) : i % 2 ? 2 : 1;
    if (tt > vie * 0.7 && (i + Math.floor(age * 20)) % 2) continue;
    const qx = x + Math.cos(a) * v * tt;
    px(g, qx, py, s, s, o.c[i % o.c.length]!);
    // les gros morceaux ont une face éclairée
    if (s > 2) px(g, qx, py, s - 1, 1, '#ffffff');
  }
}

/** Les rayons d'une bouffée : une taille sur deux ou trois, pour ne garder que peu de dessins. */
const TAILLES = [3, 4, 6, 8, 11, 15, 20, 26];

/** Une bouffée de fumée ou de poussière : bosselée, éclairée du haut à gauche ; `usure` (0 à 3) la troue. */
function bouffee(r: number, modele: number, usure: number, clair: string, sombre: string): HTMLCanvasElement {
  return garde(`bouffee:${r}:${modele}:${usure}:${clair}:${sombre}`, () => {
    const c = [clair, melangeHex(clair, sombre, 0.45), sombre, melangeHex(sombre, '#101020', 0.3)].map(encre);
    const demi = Math.ceil(r * 1.3);
    const pas = Math.max(2.5, r * 0.55);
    const m = (x: number, y: number) => bouillon(x / pas + modele * 5.1 + 20, y / pas + modele * 3.7);
    return peint(demi * 2, demi * 2, (i, j) => {
      const x = i - demi + 0.5;
      const y = j - demi + 0.5;
      const d = Math.hypot(x, y) / r;
      const n = m(x, y);
      if (1 - d * d + (n - 0.55) * 1.1 - usure * 0.24 < 0.08) return 0;
      const l = 0.5 + (x * 0.35 + y * 0.75) / (r * 1.7) - (n - m(x + 1.5, y + 2)) * 1.3;
      return c[Math.max(0, Math.min(3, Math.floor(l * 3.4 + trame(i, j) - 0.5)))]!;
    });
  });
}

/** Des volutes de fumée ou de poussière qui montent en gonflant, puis se déchirent. */
export function volutes(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  o: {
    n: number;
    large: number;
    haut: number;
    r: number;
    clair: string;
    sombre: string;
    vent?: number;
    force?: number;
  },
): void {
  const force = o.force ?? 1;
  if (force <= 0) return;
  for (let i = 0; i < o.n; i++) {
    const a = (t * 0.35 + i / o.n) % 1;
    const voulu = o.r * 1.15 * (0.4 + a * 0.9) * (0.4 + 0.6 * force);
    const r = TAILLES.reduce((p, q) => (Math.abs(q - voulu) < Math.abs(p - voulu) ? q : p));
    const usure = Math.min(4, Math.floor(a * 3.2 + (1 - force) * 3));
    if (voulu < 2 || usure > 3) continue;
    const qx = x + (h(i + 700) - 0.5) * o.large * (0.4 + a) + (o.vent ?? 0) * a;
    const qy = y - a * o.haut * (0.8 + 0.4 * h(i + 740));
    const cv = bouffee(r, i % 3, usure, o.clair, o.sombre);
    g.drawImage(cv, Math.round(qx - cv.width / 2), Math.round(qy - cv.height / 2));
  }
}

/** Des motifs tramés : un pixel sur `niveau` / 16, pour voiler sans transparence. */
const motifs = new Map<string, HTMLCanvasElement>();
export function voile(g: CanvasRenderingContext2D, c: string, alpha: number): CanvasPattern | string {
  const niveau = Math.max(1, Math.min(16, Math.round(alpha * 16)));
  const cle = `${c}:${niveau}`;
  let cv = motifs.get(cle);
  if (!cv) motifs.set(cle, (cv = peint(4, 4, (x, y) => (trame(x, y) * 16 < niveau ? encre(c) : 0))));
  return g.createPattern(cv, 'repeat') ?? c;
}

/** Des rayons de lumière en éventail autour d'un point, qui tournent lentement. */
export function rayons(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  t: number,
  c: string,
  alpha: number,
  n = 12,
): void {
  if (alpha <= 0.03) return;
  g.fillStyle = voile(g, c, alpha);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + t * 0.4;
    const l = 0.05 + 0.05 * h(i + 60);
    const long = r * (0.7 + 0.3 * h(i + 90));
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a - l) * long, y + Math.sin(a - l) * long);
    g.lineTo(x + Math.cos(a + l) * long, y + Math.sin(a + l) * long);
    g.fill();
  }
}

/** Des traits de vitesse qui convergent vers (ou fuient) un point, sur les bords de l'image seulement. */
export function traitsRadiaux(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  x: number,
  y: number,
  t: number,
  force: number,
  c = '#ffffff',
): void {
  const R = Math.hypot(W, H) * 0.6;
  for (let i = 0; i < 46 * force; i++) {
    const n = i + Math.floor(t * 22) * 53;
    const a = h(n) * Math.PI * 2;
    const r0 = R * (0.55 + 0.35 * h(n + 7));
    const l = R * (0.12 + 0.25 * h(n + 13));
    g.globalAlpha = 0.25 + 0.5 * h(n + 19);
    g.fillStyle = c;
    for (let d = 0; d < l; d += 2) {
      const e = d < l * 0.35 ? 1 : 2;
      g.fillRect(Math.round(x + Math.cos(a) * (r0 + d)), Math.round(y + Math.sin(a) * (r0 + d) * 0.75), e, e);
    }
  }
  g.globalAlpha = 1;
}
