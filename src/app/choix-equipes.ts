import { EQUIPES_DEFAUT, PERSONNAGES, place, tireEquipes, type Equipes } from '@render/personnages';
import { chargePersonnage, type Planche } from '@render/planches';
import type { VueEquipes } from '@render/equipes-vue';
import type { BandejaApp } from './app';
import { sauvePreferences } from './preferences';

/** L'écran de choix des équipes : le siège qu'on est en train de remplir, et les gestes possibles. */
export class ChoixEquipes {
  /** le siège à remplir : on commence par soi */
  siege = 0;
  /** première case visible de la rangée des personnages */
  debut = 0;
  /** l'heure (s) du dernier choix de chaque siège : le personnage fête son arrivée */
  private readonly arrivees = [-9, -9, -9, -9];
  private t = 0;

  /** la planche de chaque personnage, une fois chargée */
  private readonly galerie = new Map<string, Planche | null>();

  constructor(private readonly app: BandejaApp) {}

  async charge(base: string): Promise<void> {
    await Promise.all(PERSONNAGES.map(async (p) => this.galerie.set(p.id, await chargePersonnage(p, base))));
  }

  /** La planche de chaque siège (null : poses fixes). */
  get planches(): (Planche | null)[] {
    return this.actuelles.map((id) => this.galerie.get(id) ?? null);
  }

  ouvre(): void {
    this.siege = 0;
    this.debut = 0;
    this.app.ecranUI = 'equipes';
  }

  /** Les personnages du match : en réseau, ceux d'origine, pour que tous les écrans montrent les mêmes. */
  private get actuelles(): Equipes {
    return this.app.lan.actif ? EQUIPES_DEFAUT : this.app.pref.equipes;
  }

  private change(equipes: Equipes): void {
    equipes.forEach((id, i) => {
      if (id !== this.app.pref.equipes[i]) this.arrivees[i] = this.t;
    });
    this.app.pref.equipes = equipes;
    sauvePreferences(this.app.pref);
  }

  /** Prend ce personnage pour le siège en cours, et passe au suivant. */
  choisit(id: string): void {
    this.change(place(this.app.pref.equipes, this.siege, id));
    this.siege = (this.siege + 1) % 4;
  }

  vue(t: number): VueEquipes {
    this.t = t;
    const { app } = this;
    return {
      equipes: app.pref.equipes,
      siege: this.siege,
      debut: this.debut,
      depuis: this.arrivees.map((a) => t - a),
      planche: (id) => this.galerie.get(id) ?? null,
      onSiege: (s) => (this.siege = s),
      onPersonnage: (id) => this.choisit(id),
      onPage: (debut) => (this.debut = debut),
      onHasard: () => this.change(tireEquipes(Math.random)),
      onJoue: () => app.lanceMatch(),
      onRetour: () => app.retourMenu(),
    };
  }
}
