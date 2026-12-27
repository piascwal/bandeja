import { clamp01, freine, h } from './finale-outils';
import { disque, px } from './primitives';

/** Le feu, la fumée et les chocs des scènes de super coup : tout en disques et en points, au pixel. */
export const BRAISE = ['#ffffff', '#fff2b0', '#ffc83a', '#ff8a1a', '#d8401a', '#7a2a26', '#3a2830'] as const;

/** Une boule de feu : elle jaillit blanche, passe au jaune, à l'orange, puis se troue et devient fumée. */
function boule(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  k: number,
  c: readonly string[],
): void {
  if (k <= 0 || k >= 1) return;
  const rayon = r * freine(k * 2.2) * (1 - 0.55 * clamp01((k - 0.45) / 0.55));
  const teinte = k * (c.length - 1);
  for (let couche = 0; couche < 3; couche++) {
    const n = Math.min(c.length - 1, Math.max(0, Math.round(teinte + 1 - couche)));
    const rr = Math.round(rayon * (1 - couche * 0.3));
    if (rr > 0) disque(g, x - couche * rayon * 0.08, y - couche * rayon * 0.12, rr, c[n]!);
  }
}

/** Une explosion : un cœur, des boules de feu tout autour qui s'allument l'une après l'autre, et la fumée qui monte. */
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
  for (let i = 15; i >= 0; i--) {
    const a = h(i + graine) * Math.PI * 2;
    const d = i === 0 ? 0 : r * (0.35 + 0.75 * h(i + graine + 40)) * freine(age / duree + 0.25);
    const retard = i === 0 ? 0 : h(i + graine + 80) * 0.25 * duree;
    const k = (age - retard) / (duree * (0.65 + 0.4 * h(i + graine + 120)));
    boule(
      g,
      x + Math.cos(a) * d,
      y + Math.sin(a) * d * 0.8 - age * r * 0.35,
      r * (i === 0 ? 0.8 : 0.28 + 0.3 * h(i + graine + 160)),
      k,
      teintes,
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

/** Des volutes de fumée ou de poussière qui montent en gonflant, éclairées par-dessus. */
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
  for (const couche of [0, 1])
    for (let i = 0; i < o.n; i++) {
      const a = (t * 0.35 + i / o.n) % 1;
      const r = Math.round(o.r * (0.35 + a) * force * (a > 0.8 ? (1 - a) * 5 : 1));
      if (r < 1) continue;
      const qx = x + (h(i + 700) - 0.5) * o.large * (0.4 + a) + (o.vent ?? 0) * a;
      const qy = y - a * o.haut * (0.8 + 0.4 * h(i + 740));
      if (couche === 0) disque(g, qx, qy, r, o.sombre);
      else if (r > 2) disque(g, qx - r * 0.25, qy - r * 0.35, Math.round(r * 0.6), o.clair);
    }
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
  if (alpha <= 0) return;
  g.globalAlpha = alpha;
  g.fillStyle = c;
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
  g.globalAlpha = 1;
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
