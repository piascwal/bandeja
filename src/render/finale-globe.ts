import { bruit, encre, garde, h, peint, relief, trame } from './finale-outils';
import { canvas, disque } from './primitives';

/**
 * La Terre vue de l'espace : les vrais continents (à grands traits), les nuages qui glissent, le jour, la nuit et
 * les lumières des villes. Chaque pixel de la boule sait d'avance quel point de la carte il montre : la faire
 * tourner ne coûte qu'une lecture de carte par pixel.
 */
const TW = 512;
const TH = 256;

/** Les continents, en [longitude, latitude]. */
const TERRES: readonly (readonly number[])[] = [
  [
    -168, 66, -156, 71, -130, 70, -110, 68, -95, 69, -82, 68, -78, 62, -92, 58, -82, 52, -78, 58, -65, 59,
    -56, 52, -66, 45, -70, 42, -76, 36, -81, 31, -80, 25, -83, 29, -90, 30, -97, 27, -97, 20, -90, 21, -87,
    16, -83, 10, -78, 8, -85, 11, -95, 15, -105, 20, -113, 30, -122, 37, -125, 48, -135, 58, -150, 60, -160,
    56,
  ],
  [-55, 60, -45, 60, -22, 70, -20, 81, -40, 83, -65, 80, -55, 70],
  [
    -78, 8, -72, 12, -60, 9, -50, 1, -35, -6, -39, -16, -48, -26, -58, -36, -65, -42, -69, -53, -74, -52, -72,
    -32, -70, -18, -81, -5,
  ],
  [
    -6, 35, 10, 37, 20, 31, 32, 31, 36, 22, 43, 12, 51, 12, 40, -4, 40, -16, 33, -26, 26, -34, 18, -34, 12,
    -17, 13, -4, 9, 4, -5, 5, -14, 10, -17, 16, -10, 30,
  ],
  [
    -9, 37, -9, 43, -1, 44, -4, 48, 2, 51, 8, 54, 20, 55, 28, 60, 33, 67, 45, 68, 60, 69, 75, 73, 100, 77,
    115, 74, 140, 73, 170, 69, 180, 66, 163, 60, 157, 51, 155, 58, 140, 55, 135, 44, 128, 38, 126, 35, 122,
    39, 122, 31, 117, 23, 108, 20, 109, 12, 105, 9, 100, 13, 103, 2, 99, 8, 97, 17, 90, 22, 80, 14, 77, 8, 73,
    18, 67, 25, 57, 26, 58, 20, 50, 13, 43, 13, 35, 28, 36, 36, 27, 37, 23, 37, 20, 41, 13, 45, 18, 40, 16,
    38, 10, 44, 3, 43, 0, 39, -5, 36,
  ],
  [6, 58, 12, 56, 18, 60, 22, 65, 30, 70, 25, 71, 14, 67, 5, 62],
  [-5, 50, 1, 51, -1, 54, -3, 58, -6, 57, -4, 54],
  [131, 32, 136, 34, 141, 37, 143, 43, 139, 38],
  [
    114, -22, 122, -17, 131, -12, 137, -12, 142, -11, 146, -19, 153, -27, 149, -38, 140, -38, 131, -32, 117,
    -35,
  ],
  [44, -16, 50, -15, 47, -25, 44, -24],
  [109, 1, 117, 6, 118, -3, 111, -3],
  [95, 5, 105, -5, 102, -4],
  [131, -1, 141, -3, 150, -10, 140, -8],
  [173, -35, 178, -38, 168, -46, 172, -41],
];

/** Mer profonde, mer, forêt, prairie, désert, glace, nuage ; chacune en nuit, crépuscule, jour, plein soleil. */
const TEINTES = [
  ['#050a24', '#0c2560', '#1a4cae', '#2a68d0'],
  ['#071030', '#12367c', '#2468cc', '#3f8ce8'],
  ['#061420', '#144a34', '#2c8a44', '#4cb85a'],
  ['#0a1a20', '#2a5a34', '#5aa848', '#86d060'],
  ['#1a1420', '#7a5a34', '#d8ac58', '#f4d488'],
  ['#1a2240', '#7088b8', '#d0e4fa', '#ffffff'],
  ['#1c2444', '#7c8cc0', '#dce8fc', '#ffffff'],
].map((l) => l.map(encre));
const VILLE = encre('#ffd27a');

let cartes: { sol: Uint8Array; nuages: Uint8Array } | null = null;

function carte(): { sol: Uint8Array; nuages: Uint8Array } {
  if (cartes) return cartes;
  const [, c] = canvas(TW, TH);
  c.fillStyle = '#fff';
  for (const p of TERRES) {
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(((p[i]! + 180) / 360) * TW, ((90 - p[i + 1]!) / 180) * TH);
    c.fill();
  }
  const terre = c.getImageData(0, 0, TW, TH).data;
  const sol = new Uint8Array(TW * TH);
  const nuages = new Uint8Array(TW * TH);
  for (let y = 0; y < TH; y++) {
    const lat = 90 - (y / TH) * 180;
    for (let x = 0; x < TW; x++) {
      const n = relief((x / TW) * 48, y / 11, 48);
      // les côtes sont un peu déchiquetées
      const cx = (x + Math.round((n - 0.5) * 7) + TW) % TW;
      const cy = Math.max(0, Math.min(TH - 1, y + Math.round((bruit(x / 9, y / 9 + 40) - 0.5) * 4)));
      const estTerre = terre[(cy * TW + cx) * 4 + 3]! > 100;
      const lon = (x / TW) * 360 - 180;
      const sec =
        (lat > 13 + n * 8 && lat < 33 && lon > -17 && lon < 60) ||
        (lat < -18 && lat > -31 && lon > 118 && lon < 144) ||
        (lat > 36 && lat < 46 && lon > 58 && lon < 108);
      const i = y * TW + x;
      sol[i] =
        lat < -66 - n * 8 || lat > 74 + n * 8 || (estTerre && lon > -60 && lon < -18 && lat > 59 && n > 0.36)
          ? 5
          : estTerre
            ? sec
              ? 4
              : n > 0.5
                ? 2
                : 3
            : n > 0.52
              ? 1
              : 0;
      nuages[i] =
        relief((x / TW) * 14, y / 15 + 60, 14) + Math.abs(Math.sin(lat * 0.075)) * 0.1 > 0.7 ? 1 : 0;
    }
  }
  cartes = { sol, nuages };
  return cartes;
}

export class Globe {
  private readonly cv: HTMLCanvasElement;
  private readonly c: CanvasRenderingContext2D;
  private readonly img: ImageData;
  private readonly pixels: Uint32Array;
  /** pour chaque pixel : l'indice de la carte à longitude nulle (-1 : hors de la boule) et la lumière reçue */
  private readonly carte: Int32Array;
  private readonly jour: Uint8Array;
  private readonly sinT: number;
  private readonly cosT: number;

  /** `inclinaison` : la latitude (degrés) vue de face ; `soleil` : d'où vient la lumière (x à droite, y en haut, z vers nous). */
  constructor(
    readonly R: number,
    inclinaison: number,
    soleil: readonly [number, number, number],
  ) {
    const d = R * 2 + 1;
    [this.cv, this.c] = canvas(d, d);
    this.img = this.c.createImageData(d, d);
    this.pixels = new Uint32Array(this.img.data.buffer);
    this.carte = new Int32Array(d * d).fill(-1);
    this.jour = new Uint8Array(d * d);
    const a = (inclinaison * Math.PI) / 180;
    this.sinT = Math.sin(a);
    this.cosT = Math.cos(a);
    const ls = Math.hypot(...soleil);
    for (let j = 0; j < d; j++)
      for (let i = 0; i < d; i++) {
        const nx = (i - R) / R;
        const ny = (R - j) / R;
        const r2 = nx * nx + ny * ny;
        if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2);
        const Y = ny * this.cosT + nz * this.sinT;
        const Z = -ny * this.sinT + nz * this.cosT;
        const ligne = Math.min(
          TH - 1,
          Math.floor((0.5 - Math.asin(Math.max(-1, Math.min(1, Y))) / Math.PI) * TH),
        );
        const col = Math.floor((Math.atan2(nx, Z) / (Math.PI * 2) + 0.5) * TW) & (TW - 1);
        this.carte[j * d + i] = ligne * TW + col;
        const l = (nx * soleil[0] + ny * soleil[1] + nz * soleil[2]) / ls;
        this.jour[j * d + i] = Math.max(
          0,
          Math.min(3, Math.floor(1.15 + l * 2.3 + (trame(i, j) - 0.5) * 0.9)),
        );
      }
  }

  /** Dessine la Terre, la longitude `lon` (degrés) face à nous ; `derive` : l'avance des nuages (degrés). */
  dessine(g: CanvasRenderingContext2D, cx: number, cy: number, lon: number, derive = 0): void {
    const { sol, nuages } = carte();
    const { carte: ou, jour, pixels, R } = this;
    const dec = Math.round((lon / 360) * TW);
    const decN = dec + Math.round((derive / 360) * TW);
    for (let p = 0; p < ou.length; p++) {
      const m = ou[p]!;
      if (m < 0) continue;
      const ligne = m & ~(TW - 1);
      const k = jour[p]!;
      const i = ligne + ((m + dec) & (TW - 1));
      const type = nuages[ligne + ((m + decN) & (TW - 1))] ? 6 : sol[i]!;
      pixels[p] =
        k === 0 && type > 1 && type < 5 && (i * 2654435761) >>> 24 > 236 ? VILLE : TEINTES[type]![k]!;
    }
    this.c.putImageData(this.img, 0, 0);
    // l'atmosphère : un liseré bleu tramé
    g.globalAlpha = 0.28;
    disque(g, cx, cy, R + Math.max(3, Math.round(R * 0.05)), '#3f7dff');
    g.globalAlpha = 0.6;
    disque(g, cx, cy, R + 1, '#8fc6ff');
    g.globalAlpha = 1;
    g.drawImage(this.cv, Math.round(cx) - R, Math.round(cy) - R);
  }

  /** Où se voit un point du globe, `alt` rayons au-dessus du sol, quand `lon0` est face à nous ; z < 0 : derrière. */
  place(lon: number, lat: number, alt: number, lon0: number): { x: number; y: number; z: number } {
    const a = ((lon - lon0) * Math.PI) / 180;
    const b = (lat * Math.PI) / 180;
    const r = this.R * (1 + alt);
    const Y = Math.sin(b);
    const Z = Math.cos(b) * Math.cos(a);
    return {
      x: r * Math.cos(b) * Math.sin(a),
      y: -r * (Y * this.cosT - Z * this.sinT),
      z: r * (Y * this.sinT + Z * this.cosT),
    };
  }
}

const globes = new Map<string, Globe>();
/** Le globe de cette taille et de cet éclairage, préparé une seule fois. */
export function globe(R: number, inclinaison: number, soleil: readonly [number, number, number]): Globe {
  const cle = `${R}:${inclinaison}:${soleil.join()}`;
  let b = globes.get(cle);
  if (!b) {
    if (globes.size > 5) globes.clear();
    b = new Globe(R, inclinaison, soleil);
    globes.set(cle, b);
  }
  return b;
}

/** Une petite lune grêlée. */
export const petiteLune = (r: number): HTMLCanvasElement =>
  garde(`petite-lune:${r}`, () => {
    const c = ['#3a3e58', '#7c8098', '#b8bccc', '#e8eaf4'].map(encre);
    return peint(r * 2 + 1, r * 2 + 1, (i, j) => {
      const x = (i - r) / r;
      const y = (j - r) / r;
      if (x * x + y * y > 1) return 0;
      const l =
        -x * 0.6 -
        y * 0.4 +
        Math.sqrt(1 - x * x - y * y) * 0.6 -
        (relief(i / 4, j / 4 + h(r)) > 0.58 ? 0.35 : 0);
      return c[Math.max(0, Math.min(3, Math.floor(1 + l * 2.4 + (trame(i, j) - 0.5) * 0.8)))]!;
    });
  });
