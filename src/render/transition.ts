import type { Vue } from './vue';

const DUREE = 0.45;
const CASE = 16;

/** Le passage du menu au match (et retour) : un damier qui couvre l'écran se dissout en diagonale. */
export class Transition {
  private enMatch: boolean | null = null;
  private reste = 0;

  suit(enMatch: boolean, dt: number): void {
    if (this.enMatch !== null && enMatch !== this.enMatch) this.reste = DUREE;
    else this.reste = Math.max(0, this.reste - dt);
    this.enMatch = enMatch;
  }

  dessine(v: Vue): void {
    if (this.reste <= 0) return;
    const { g, W, H } = v;
    const k = 1 - this.reste / DUREE;
    for (let y = 0; y < H; y += CASE) {
      for (let x = 0; x < W; x += CASE) {
        const retard = ((x + y) / (W + H)) * 0.6;
        const t = Math.min(1, Math.max(0, (k - retard) / 0.4));
        const c = Math.round(CASE * (1 - t));
        if (c <= 0) continue;
        g.fillStyle = ((x + y) / CASE) % 2 ? '#0b1030' : '#070914';
        g.fillRect(x + (CASE - c) / 2, y + (CASE - c) / 2, c, c);
      }
    }
  }
}
