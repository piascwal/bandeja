import { encre, garde, h, peint, relief, trame } from './finale-outils';
import { px } from './primitives';

/** Les ciels des scènes de super coup : dégradés tramés, espace étoilé, nuages. Calculés une fois, puis recopiés. */

/** Un dégradé tramé de haut en bas entre plusieurs couleurs. */
export function degrade(W: number, haut: number, couleurs: readonly string[]): HTMLCanvasElement {
  return garde(`degrade:${W}:${haut}:${couleurs.join()}`, () => {
    const e = couleurs.map(encre);
    return peint(W, haut, (x, y) => {
      const k = (y / haut) * (e.length - 1);
      return e[Math.min(e.length - 1, Math.floor(k + trame(x, y)))]!;
    });
  });
}

const VIDE = ['#02030a', '#060a1e', '#0c1234', '#1a1a4e', '#2c2468'].map(encre);

/** L'espace : une nébuleuse tramée et ses étoiles ; quelques-unes scintillent. `dx` : le ciel défile. */
export function espace(g: CanvasRenderingContext2D, W: number, H: number, t: number, dx = 0): void {
  const large = W * 2;
  const fond = garde(`espace:${W}:${H}`, () =>
    peint(large, H, (x, y) => {
      const etoile = h(x * 3.1 + y * 517.7);
      if (etoile > 0.9985) return encre('#ffffff');
      if (etoile > 0.996) return encre('#7f8fc8');
      // la voie lactée : une bande en biais, plus dense par endroits, qui se raccorde sur les bords
      const bande =
        1 - Math.min(1, Math.abs(y - H * (0.42 + 0.22 * Math.sin((x / large) * Math.PI * 2))) / (H * 0.42));
      const k = bande * (0.2 + relief((x / large) * 12, y / 38, 12) * 1.5) * 2.9 - 0.5;
      return VIDE[Math.max(0, Math.min(VIDE.length - 1, Math.floor(k + trame(x, y))))]!;
    }),
  );
  const d = Math.round(((dx % large) + large) % large);
  g.drawImage(fond, -d, 0);
  if (d > large - W) g.drawImage(fond, large - d, 0);
  for (let i = 0; i < 16; i++) {
    const eclat = h(i + Math.floor(t * 5 + i * 0.4) * 17);
    if (eclat < 0.35) continue;
    const x = (((h(i + 200) * W - dx * 0.5) % W) + W) % W;
    const y = h(i + 230) * H;
    px(g, x, y, 1, 1, '#ffffff');
    if (eclat > 0.75) {
      px(g, x - 1, y, 3, 1, '#c8d8ff');
      px(g, x, y - 1, 1, 3, '#c8d8ff');
    }
  }
}

/** Un nuage joufflu, éclairé par le haut ; `teintes` : clair, moyen, ombre. */
export function nuage(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  graine: number,
  teintes: readonly [string, string, string] = ['#ffffff', '#dbe9ff', '#a9c4ee'],
): void {
  const l = Math.max(12, Math.round(w / 8) * 8);
  const hh = Math.round(l * 0.42);
  const cv = garde(`nuage:${l}:${graine}:${teintes.join()}`, () => {
    const bosses = Array.from({ length: 7 }, (_, i) => {
      const r = hh * (0.28 + 0.24 * h(graine * 9 + i)) * (1 - Math.abs(i - 3) * 0.11);
      return { x: l * (0.14 + i * 0.12), y: hh * 0.92 - r * (0.75 + 0.35 * h(graine * 5 + i + 20)), r };
    });
    const e = teintes.map(encre);
    return peint(l, hh, (i, j) => {
      let lumiere = -1;
      for (const b of bosses) {
        const d = Math.hypot(i - b.x, (j - b.y) * 1.1) / b.r;
        if (d < 1) lumiere = Math.max(lumiere, 1 - d * 0.35 - ((j - b.y + b.r) / (2 * b.r)) * 0.9);
      }
      if (lumiere < 0 && !(j > hh * 0.72 && j < hh * 0.92 && i > l * 0.12 && i < l * 0.88)) return 0;
      const k = lumiere + (trame(i, j) - 0.5) * 0.2;
      return e[k > 0.42 ? 0 : k > 0.12 ? 1 : 2]!;
    });
  });
  g.drawImage(cv, Math.round(x - l / 2), Math.round(y - hh / 2));
}
