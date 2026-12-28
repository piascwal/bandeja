import { voile } from './finale-feu';
import { personnage } from './finale-foule';
import { marin } from './finale-marin';
import { iceberg } from './finale-iceberg';
import { ecume, nuitEnMer } from './finale-mer';
import { freine, h, lisse, tremble } from './finale-outils';
import { paquebot } from './finale-paquebot';
import { texte } from './police';
import { px } from './primitives';

/** La montée du suspense, plan par plan. `s` : l'heure du plan (s) ; `t` : celle de la scène, pour ce qui vit. */
type Plan = (g: CanvasRenderingContext2D, W: number, H: number, s: number, t: number) => void;

/** Plan large : le paquebot illuminé glisse dans la nuit ; la caméra le dépasse et découvre ce qui l'attend. */
export const croisiere: Plan = (g, W, H, s, t) => {
  const cam = W * 0.62 * lisse((s - 0.5) / 1.9);
  const hy = Math.round(H * 0.56);
  nuitEnMer(g, W, H, hy, t, { lune: W * 0.2 - cam * 0.08, dx: cam });
  const berg = iceberg(W * 0.4, H * 0.42);
  g.drawImage(berg, Math.round(W * 1.12 - cam), hy + 7 - berg.height);
  g.fillStyle = voile(g, '#7fb4dc', 0.3);
  g.fillRect(Math.round(W * 1.16 - cam), hy + 8, Math.round(W * 0.32), 5);
  paquebot(g, W * 0.04 + s * W * 0.075 - cam, hy + Math.round(H * 0.14), W * 0.62, t);
};

/** Dans la hune : la vigie scrute la nuit aux jumelles, voit la masse blanche, et sonne la cloche. */
export const vigie: Plan = (g, W, H, s, t) => {
  const vu = s > 0.65;
  const cam = lisse(s / 1.6) * 10;
  const hy = Math.round(H * 0.7);
  g.save();
  const roulis = Math.sin(t * 1.4) * 2;
  g.translate(0, roulis);
  nuitEnMer(g, W, H, hy, t, { lune: W * 0.12, dx: s * 20 });
  const taille = 0.34 + 0.12 * s;
  const berg = iceberg(W * 0.42, H * 0.5);
  const w = berg.width * taille * 1.6;
  const ht = berg.height * taille * 1.6;
  g.drawImage(
    berg,
    Math.round(W * 0.8 - w / 2 + cam),
    Math.round(hy + 3 - ht),
    Math.round(w),
    Math.round(ht),
  );
  g.restore();
  // le mât, ses haubans, et la hune cerclée de fer
  const mx = Math.round(W * 0.33 - cam);
  for (let x = 0; x < 15; x++)
    px(
      g,
      mx - 7 + x,
      0,
      1,
      H,
      ['#2a1f22', '#4a3630', '#7a5a44', '#a07c5a', '#7a5a44', '#4a3630'][Math.floor(x / 2.6)]!,
    );
  for (let y = 0; y < H; y += 3) {
    px(g, mx - 9 - y * 0.42, y, 1, 3, '#5a6384');
    px(g, mx + 9 + y * 0.42, y, 1, 3, '#5a6384');
    if (y % 24 === 0)
      for (let q = -1; q < 2; q += 2)
        px(g, q < 0 ? mx - 9 - y * 0.42 : mx + 8, y, y * 0.42 + 2, 1, '#3e4666');
  }
  const pied = Math.round(H * 0.7);
  marin(g, mx - 40, pied + 6, 0, vu, t);
  marin(g, mx + 40, pied + 8, 1, vu, t);
  const bx = mx - 78;
  for (let y = 0; y < 52; y++) {
    const demi = 78 - (y / 52) ** 2 * 22;
    for (let x = -demi; x < demi; x++) {
      const rond = x / demi;
      const l = 0.75 - Math.abs(rond + 0.35) * 0.8 + (h(Math.floor((x + 90) / 9)) - 0.5) * 0.25;
      const n = y < 4 || (y > 24 && y < 28) ? 2 : 0;
      const c = n ? ['#1e2338', '#4a5273', '#8f98b4'] : ['#1c1414', '#3a2824', '#5e4234'];
      px(
        g,
        bx + 78 + x,
        pied + y,
        1,
        1,
        Math.floor(x + 90) % 9 === 0 && !n ? '#120c0e' : c[Math.max(0, Math.min(2, Math.floor(l * 3)))]!,
      );
    }
  }
  // la corde de la cloche, dans son poing
  if (vu) for (let y = Math.round(H * 0.13) + 24; y < pied - 78; y += 2) px(g, mx + 67, y, 1, 1, '#b7a48e');
  cloche(g, mx + 67, Math.round(H * 0.13), vu ? s - 0.65 : -1);
  if (vu) texte(g, '!', mx - 40, H * 0.7 - 122 - freine((s - 0.65) / 0.15) * 6, '#ff4a4a', 4, 'c');
};

/** La cloche de quart, qui sonne à toute volée quand il a vu l'iceberg. */
function cloche(g: CanvasRenderingContext2D, x: number, y: number, age: number): void {
  const a = age < 0 ? 0 : Math.sin(age * 26) * 0.55;
  px(g, x - 40, y - 4, 44, 3, '#3a2824');
  g.save();
  g.translate(x, y);
  g.rotate(a);
  for (let j = 0; j < 22; j++) {
    const demi = 5 + (j / 22) ** 3 * 8 + (j > 2 ? 2 : 0);
    for (let i = -demi; i < demi; i++)
      px(g, i, j, 1, 1, i < -demi * 0.4 ? '#fff0b0' : i < demi * 0.35 ? '#d9a441' : '#7e5420');
  }
  px(g, -2 - a * 9, 22, 4, 4, '#4a3018');
  g.restore();
  if (age < 0) return;
  for (let n = 0; n < 3; n++) {
    const k = (age * 2.4 + n / 3) % 1;
    for (const d of [-1, 1])
      for (let i = -8; i <= 8; i++)
        px(
          g,
          x + d * (20 + k * 26 + Math.cos(i / 8) * 6),
          y + 12 + i * (1 + k),
          1,
          2,
          k < 0.6 ? '#ffe9a8' : '#7a6a4a',
        );
  }
}

/**
 * Depuis le pont avant, dans la peau d'un passager : l'iceberg grossit droit devant, la barre est à fond, et
 * l'avant ne tourne pas assez vite... La muraille passe au ras du bastingage.
 */
export const collision: Plan = (g, W, H, s, t) => {
  const vire = lisse((s - 1.45) / 1.45); // l'avant s'écarte enfin
  const pres = Math.min(1, s / 2.75);
  const hy = Math.round(H * 0.42);
  const [dx, dy] = tremble(t, 0.6 + pres * 1.8 + (s > 1.9 && s < 2.8 ? 2.5 : 0));
  g.save();
  g.translate(W / 2 + dx, H / 2 + dy);
  g.rotate(-0.07 * Math.sin(vire * Math.PI));
  g.translate(-W / 2, -H / 2);
  nuitEnMer(g, W, H, hy, t, { lune: W * 0.1 + vire * 60, avance: 0.9 });
  // il grossit comme un objet qu'on rejoint : lentement, puis d'un coup
  const loin = 1 / (1.04 - pres * 0.88);
  const l = W * 0.2 * loin;
  const ht = H * 0.25 * loin;
  const bx = W * 0.52 + vire ** 1.5 * W * 0.95;
  const pas = 1.18 ** Math.round(Math.log(loin) / Math.log(1.18)); // des tailles rondes : peu de dessins à garder
  const berg = iceberg(W * 0.2 * pas, H * 0.25 * pas);
  const by = hy + 4 + loin * 5;
  g.drawImage(berg, Math.round(bx - l / 2), Math.round(by - ht), Math.round(l), Math.round(ht));
  ecume(g, bx, by, l * 0.8, t, Math.min(2.2, 0.4 * loin));
  g.restore();
  g.save();
  g.translate(-dx, -dy + Math.sin(t * 2) * 1.5);
  gaillard(g, W, H);
  // des éclats de glace pleuvent sur le pont quand on le frôle
  for (let i = 0; i < 46; i++) {
    const a = s - 2.1 - h(i) * 0.5;
    if (a < 0) continue;
    const y = -10 + a * a * 460 + h(i + 5) * 30;
    const sol = H * (0.74 + 0.24 * h(i + 31));
    const taille = 1 + Math.floor(h(i + 77) * 4);
    px(
      g,
      W * (0.98 - h(i + 13) * 0.62) - a * 40,
      Math.min(y, sol),
      taille,
      taille,
      i % 3 ? '#e4f4ff' : '#93c0df',
    );
  }
  const peur = s > 0.9;
  for (const [n, fx, sens] of [
    [61, 0.17, 1],
    [44, 0.27, 1],
    [47, 0.36, 1],
    [66, 0.66, -1],
    [68, 0.76, -1],
  ] as const) {
    const fuit = s > 2 && fx > 0.5;
    const x = W * fx - (fuit ? (s - 2) * 90 : 0);
    personnage(
      g,
      x,
      H + 16 + h(n) * 8,
      n,
      fuit ? 'court' : peur ? (n % 2 ? 'bras' : 'pointe') : 'debout',
      t,
      fuit ? -1 : sens,
      3,
    );
  }
  g.restore();
};

/** Le pont avant, vu vers la proue : planches qui convergent, bastingage, treuils, chaînes d'ancre. */
function gaillard(g: CanvasRenderingContext2D, W: number, H: number): void {
  const haut = Math.round(H * 0.6);
  const cx = W / 2;
  for (let y = haut; y < H + 4; y++) {
    const k = (y - haut) / (H - haut);
    const demi = 12 + k ** 0.8 * W * 0.5;
    for (let i = -9; i < 9; i++) {
      const x0 = cx + (i / 9) * demi;
      const w = demi / 9 + 1;
      const c = ['#4a3a34', '#5a463c', '#6a5446', '#54423a'][(i + 9) % 4]!;
      px(g, x0, y, w, 1, k < 0.05 ? '#2a2226' : c);
      px(g, x0, y, 1, 1, '#2a2024');
    }
    // le bordé blanc de part et d'autre
    for (const d of [-1, 1]) {
      px(g, cx + d * demi - (d < 0 ? 5 : 0), y, 5, 1, '#8f98b4');
      px(g, cx + d * (demi + 4) - (d < 0 ? 3 : 0), y, 3, 1, '#0e111f');
    }
  }
  for (const d of [-1, 1]) {
    let avant: [number, number] | null = null;
    for (let i = 0; i <= 9; i++) {
      const k = (i / 9) ** 1.7;
      const x = cx + d * (12 + k ** 0.8 * W * 0.5);
      const y = haut + k * (H - haut);
      const h0 = 9 + k * 44;
      px(g, x, y - h0, 1 + k * 3, h0, '#c9d2e8');
      if (avant)
        for (const q of [1, 0.62, 0.3])
          for (let j = 0; j <= 30; j++) {
            const a = j / 30;
            const ax = avant[0] + (x - avant[0]) * a;
            const ka = ((i - 1 + a) / 9) ** 1.7;
            px(
              g,
              ax,
              haut + ka * (H - haut) - (9 + ka * 44) * q,
              2 + ka * 3,
              1 + ka * 1.5,
              q === 1 ? '#eef3ff' : '#8f98b4',
            );
          }
      avant = [x, y];
    }
  }
  // le mât de pavillon, à la pointe, et les deux treuils
  px(g, cx, haut - 46, 2, 48, '#b7a48e');
  for (const d of [-1, 1]) {
    const x = cx + d * 34;
    const y = Math.round(H * 0.76);
    for (let j = 0; j < 15; j++)
      px(g, x - 9, y + j, 18, 1, ['#8f98b4', '#6a7392', '#3e4666'][Math.floor(j / 5)]!);
    px(g, x - 12, y + 3, 3, 9, '#2a3048');
    px(g, x + 9, y + 3, 3, 9, '#2a3048');
    for (let j = 0; j < 9; j++)
      px(g, x - d * j * 2.6 - 1, y - 2 - j * 3, 3, 2, j % 2 ? '#2a3048' : '#6a7392');
  }
}
