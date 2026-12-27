import { MoteurSon } from '@audio/son';
import { JEUX, NIVEAUX, PAS } from '@core/constants';
import { nouvellePartie, pas } from '@core/partie';
import type { Partie } from '@core/types';
import { optionsBoutons } from '@input/disposition';
import { Entrees, type PointLogique } from '@input/entrees';
import type { OngletCommandes } from '@render/commandes-aide';
import { construitDecor, type Decor } from '@render/decor';
import { Effets } from '@render/effets';
import { MemoireHud } from '@render/hud-memoire';
import { C } from '@render/palette';
import { chargePlanches, type Planche } from '@render/planches';
import { Projection } from '@render/projection';
import { VueJoueurs } from '@render/regard';
import { chargeSprites, type SpritesEquipe } from '@render/sprites';
import { boutonSous, type ZoneBouton } from '@render/ui';
import type { Vue } from '@render/vue';
import { joueEvenements } from './evenements';
import { estAutonome, PleinEcranAuPremierGeste } from './plein-ecran';
import { chargePreferences, sauvePreferences, type Preferences } from './preferences';
import { ParcoursLan } from './parcours-lan';
import { MiseAJour } from './mise-a-jour';
import { codeDuLien } from '@piascwal/lan-kit';
import { PasseScene } from './passe-scene';
import { Ralenti } from './ralenti';
import { rendu } from './rendu';
import { Transition } from '@render/transition';

export type EcranUI =
  | 'menu'
  | 'reglages'
  | 'commandes'
  | 'multi-choix'
  | 'ligne'
  | 'lan-liste'
  | 'lan-salon'
  | 'jeu'
  | 'pause'
  | 'fin';

/**
 * L'application : canevas et mise à l'échelle, boucle de jeu à pas fixe,
 * écrans (menu, match, pause, fin), préférences. La simulation (src/core)
 * ne connaît rien de tout ça : on lui passe les commandes du joueur, et on
 * joue les évènements qu'elle émet.
 */
export class BandejaApp {
  readonly g: CanvasRenderingContext2D;
  readonly K = new Projection();
  readonly effets = new Effets();
  readonly vueJoueurs = new VueJoueurs();
  /** ce que le tableau des scores anime (points qui changent, jauge qui monte) */
  readonly hud = new MemoireHud();
  readonly pref: Preferences = chargePreferences();
  readonly son = new MoteurSon(this.pref.son);
  readonly entrees: Entrees;
  /** le multijoueur Wi-Fi : liste des parties, salle d'attente, match en réseau */
  readonly lan = new ParcoursLan(this);
  /** la mise à jour proposée au joueur (jamais bloquante) */
  readonly maj = new MiseAJour();
  /** le rejeu au ralenti des beaux points */
  readonly ralenti = new Ralenti();
  /** Taille logique de l'écran (gros pixels du décor) et facteur d'agrandissement. */
  W = 400;
  H = 200;
  ECHELLE = 1;
  portrait = false;
  decor: Decor | null = null;
  sprites: [SpritesEquipe, SpritesEquipe] | null = null;
  planches: (Planche | null)[] = [];
  jeu: Partie;
  ecranUI: EcranUI = 'menu';
  /** onglet de l'aide des commandes dans les réglages */
  ongletCommandes: OngletCommandes = 'tactile';
  /** boutons de l'image en cours (recalculés à chaque image) */
  boutons: ZoneBouton[] = [];
  private readonly plein = new PleinEcranAuPremierGeste();
  /**
   * Hors app installée, un écran « appuyez pour commencer » couvre le menu :
   * ce premier geste ne fait que passer en plein écran, sans toucher JOUER,
   * pour que la bannière du navigateur ait disparu avant le match.
   */
  attenteDemarrage = !estAutonome();
  private dernier = 0;
  /** la jauge du super coup de chaque équipe était pleine à l'image précédente */
  private jaugePleine: [boolean, boolean] = [false, false];
  private cumul = 0;
  private ralentiAvant = false;
  /** les réglages ont été ouverts depuis la pause d'un match */
  reglagesEnPause = false;
  readonly transition = new Transition();
  readonly passe = new PasseScene();

  constructor(readonly ecran: HTMLCanvasElement) {
    this.g = ecran.getContext('2d')!;
    this.jeu = this.partie('demo');
    this.entrees = new Entrees(ecran, {
      dims: () => ({ W: this.W, H: this.H }),
      versLogique: (e) => this.versLogique(e),
      portrait: () => this.portrait,
      enJeu: () => this.ecranUI === 'jeu' && !this.ralenti.actif && !this.effets.finale.actif,
      boutons: () => optionsBoutons(this.jeu),
      parade: () => this.jeu.parade !== null && this.jeu.parade.eq === this.jeu.humain?.eq,
      geste: () => {
        this.son.init();
        if (!this.attenteDemarrage || this.ecranUI !== 'menu') return false;
        this.attenteDemarrage = false;
        return true;
      },
      pleinEcran: () => this.plein.tente(),
      pause: () => this.pause(true),
      basculePause: () => {
        if (this.ecranUI === 'commandes') this.ecranUI = 'reglages';
        else if (this.ecranUI === 'reglages') this.ouvreReglages(false);
        else if (this.ecranUI === 'multi-choix') this.ecranUI = 'menu';
        else if (this.ecranUI === 'ligne') this.lan.ligne.retour();
        else if (this.ecranUI === 'lan-liste' || this.ecranUI === 'lan-salon') this.lan.quitte();
        else if (this.ecranUI === 'jeu' || this.ecranUI === 'pause') this.pause(this.ecranUI === 'jeu');
      },
      valide: () => {
        if (this.ralenti.actif || this.effets.finale.actif) this.passeRalenti();
        else if (this.ecranUI === 'menu' || (this.ecranUI === 'fin' && !this.lan.actif)) this.lanceMatch();
        else if (this.ecranUI === 'pause') this.pause(false);
      },
      appuiInterface: (p) => this.appuiInterface(p),
    });
  }

  /** Charge les dessins, cale l'écran et lance la boucle. */
  async demarre(): Promise<void> {
    const base = import.meta.env.BASE_URL;
    [this.sprites, this.planches] = await Promise.all([chargeSprites(base), chargePlanches(base)]);
    window.addEventListener('resize', () => this.dispose());
    window.addEventListener('orientationchange', () => setTimeout(() => this.dispose(), 120));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      this.son.tais();
      if (this.ecranUI === 'jeu') this.pause(true);
    });
    this.dispose();
    this.ouvreInvitation();
    this.dernier = performance.now();
    requestAnimationFrame((t) => this.boucle(t));
  }

  /** Le jeu a été ouvert par un lien d'invitation (`#salon=CODE`) : on propose de rejoindre ce salon. */
  private ouvreInvitation(): void {
    const code = codeDuLien(location.hash);
    if (!code) return;
    history.replaceState(null, '', location.pathname + location.search);
    this.lan.ligne.surInvitation(code);
  }

  get vue(): Vue {
    return { g: this.g, W: this.W, H: this.H, K: this.K };
  }

  private partie(mode: 'match' | 'demo'): Partie {
    return this.adopte(
      nouvellePartie({ mode, niveau: this.pref.niveau, jeux: this.pref.jeux, aide: this.pref.aide }),
    );
  }

  /** Cale la vue : la même pour tous les joueurs (équipe 0 à droite, équipe 1 à gauche). */
  adopte(jeu: Partie): Partie {
    const miroir = jeu.humain?.miroir ?? true;
    this.K.miroir = miroir;
    this.vueJoueurs.miroir = miroir;
    return jeu;
  }

  /** Recalcule l'échelle, la projection et le décor quand la fenêtre change. */
  dispose(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const dw = Math.round(window.innerWidth * dpr);
    const dh = Math.round(window.innerHeight * dpr);
    this.ecran.width = dw;
    this.ecran.height = dh;
    this.portrait = window.innerHeight > window.innerWidth * 1.05;
    this.ECHELLE = Math.max(
      1,
      Math.floor(this.portrait ? Math.min(dh / 360, dw / 180) : Math.min(dh / 196, dw / 360)),
    );
    this.W = Math.ceil(dw / this.ECHELLE);
    this.H = Math.ceil(dh / this.ECHELLE);
    this.g.imageSmoothingEnabled = false;
    // en portrait, on prépare quand même la piste en paysage : elle sera prête au retournement
    const [lw, lh] = this.portrait ? [Math.max(this.W, this.H), Math.min(this.W, this.H)] : [this.W, this.H];
    this.K.place(lw, lh, !this.pref.bandeCommandes);
    this.decor = construitDecor(this.K, lw, lh);
  }

  private versLogique(e: PointerEvent): PointLogique {
    const r = this.ecran.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * (this.ecran.width / this.ECHELLE),
      y: ((e.clientY - r.top) / r.height) * (this.ecran.height / this.ECHELLE),
    };
  }

  private appuiInterface(p: PointLogique): void {
    const b = boutonSous(this.boutons, p.x, p.y);
    if (!b) return;
    this.son.clic();
    b.act();
  }

  // ------------------------------------------------------------ écrans

  lanceMatch(): void {
    this.son.init();
    this.plein.relance();
    this.jeu = this.partie('match');
    this.ralenti.reinitialise();
    this.effets.vide();
    this.entrees.reinitialise();
    this.ecranUI = 'jeu';
    this.effets.annonce(
      'PRETS ?',
      `${NIVEAUX[this.pref.niveau]!.nom} - VOUS : EN HAUT A DROITE`,
      C.blanc,
      1.5,
    );
  }

  retourMenu(): void {
    this.jeu = this.partie('demo');
    this.ecranUI = 'menu';
    this.effets.banniere = null;
  }

  pause(oui: boolean): void {
    if (this.ecranUI !== 'jeu' && this.ecranUI !== 'pause') return;
    if (oui) this.ralenti.arrete();
    // en réseau, la pause est partagée : c'est l'hôte qui fige la partie pour tout le monde
    if (this.lan.actif) {
      this.lan.demandePause(oui);
      return;
    }
    this.ecranUI = oui ? 'pause' : 'jeu';
    this.entrees.reinitialise();
  }

  /**
   * Toucher l'écran pendant une scène (fin de super coup, rejeu) : seul, on passe tout de suite ;
   * en réseau, la scène continue jusqu'à ce que tous les joueurs aient touché (voir `PasseScene`).
   */
  passeRalenti(): void {
    this.passe.demande();
  }

  ouvreCommandes(oui: boolean): void {
    this.ecranUI = oui ? 'commandes' : 'reglages';
  }

  /** Bande réservée aux commandes sous la piste, ou piste plein écran : la projection et le décor sont recalculés. */
  basculeBande(): void {
    this.pref.bandeCommandes = !this.pref.bandeCommandes;
    sauvePreferences(this.pref);
    this.dispose();
  }

  basculeSecousses(): void {
    this.pref.secoussesReduites = !this.pref.secoussesReduites;
    sauvePreferences(this.pref);
  }

  /** Les réglages s'ouvrent du menu ou de la pause, et y reviennent ; le match reste figé derrière. */
  ouvreReglages(oui: boolean): void {
    if (oui) this.reglagesEnPause = this.ecranUI === 'pause';
    this.ecranUI = oui ? 'reglages' : this.reglagesEnPause ? 'pause' : 'menu';
    if (!oui) this.reglagesEnPause = false;
  }

  niveauSuivant(): void {
    this.pref.niveau = (this.pref.niveau + 1) % NIVEAUX.length;
    sauvePreferences(this.pref);
  }

  jeuxSuivants(): void {
    this.pref.jeux = (this.pref.jeux + 1) % JEUX.length;
    sauvePreferences(this.pref);
  }

  basculeAide(): void {
    this.pref.aide = !this.pref.aide;
    sauvePreferences(this.pref);
  }

  basculeSon(): void {
    this.pref.son = !this.pref.son;
    this.son.active(this.pref.son);
    sauvePreferences(this.pref);
  }

  private finMatch(): void {
    this.ecranUI = 'fin';
    this.entrees.reinitialise();
    const moi = this.jeu.humain?.eq ?? 0;
    const gagne = this.jeu.jeux[moi] > this.jeu.jeux[moi === 0 ? 1 : 0];
    const n = this.pref.niveau;
    this.pref.matchs[n] = (this.pref.matchs[n] ?? 0) + 1;
    if (gagne) this.pref.victoires[n] = (this.pref.victoires[n] ?? 0) + 1;
    sauvePreferences(this.pref);
  }

  /** Quand la jauge du super coup d'une équipe vient d'être pleine : une petite fanfare, sans bannière (la jauge et le bouton doré suffisent). */
  private surveilleJauges(): void {
    if (this.jeu.mode !== 'match') return;
    for (const eq of [0, 1] as const) {
      const pleine = this.jeu.jaugeSmash[eq] >= 1;
      if (pleine && !this.jaugePleine[eq]) this.son.superPret();
      this.jaugePleine[eq] = pleine;
    }
  }

  // ------------------------------------------------------------ boucle

  private boucle(t: number): void {
    const dt = Math.min(0.05, (t - this.dernier) / 1000);
    this.dernier = t;
    const lan = this.lan;
    const actif = !this.portrait && this.ecranUI !== 'pause' && !this.reglagesEnPause;
    lan.avance(dt);
    if (lan.actif && !lan.hote) {
      // invité : on ne simule rien, on dessine ce que l'hôte envoie
      if (!this.portrait && (this.ecranUI === 'jeu' || this.ecranUI === 'fin')) lan.tourInvite(dt);
    } else if (actif && this.ecranUI !== 'fin' && this.ecranUI !== 'lan-salon') {
      // un gros impact fige l'image un instant (jamais en réseau : l'hôte simule pour tout le monde)
      if (this.effets.gel > 0 && !lan.actif) this.effets.gel -= dt;
      else this.cumul += dt;
      if (lan.hote) this.cumul = lan.simuleHote(this.cumul);
      else {
        const lire = () => this.entrees.lireCommande();
        while (this.cumul >= PAS) {
          pas(this.jeu, PAS, lire);
          this.cumul -= PAS;
        }
      }
    }
    this.vueJoueurs.majTous(this.jeu);
    const evs = this.jeu.evenements.splice(0);
    joueEvenements(this.jeu, evs, this.effets, this.son, this.K);
    lan.diffuseApres(evs);
    // le terrain est réparé quand le jeu reprend sur un nouveau point
    if (this.jeu.phase === 'service') {
      this.effets.repare();
      this.effets.journal.length = 0;
    }
    this.ralenti.journal = this.effets.journal;
    if (this.ecranUI === 'jeu') {
      this.ralenti.suit(this.jeu, dt, this.K.miroir, this.effets.finale);
      // le ralenti commence : le cratère du super coup ne restent pas affichés après lui
      if (this.ralenti.actif && !this.ralentiAvant) this.effets.repare();
      this.ralentiAvant = this.ralenti.actif;
      this.passe.maj(this);
      this.surveilleJauges();
    }
    if (!lan.actif && this.jeu.mode === 'match' && this.jeu.phase === 'fin' && this.ecranUI === 'jeu')
      this.finMatch();
    if (actif) this.effets.maj(dt);
    this.transition.suit(this.ecranUI === 'jeu' || this.ecranUI === 'pause' || this.reglagesEnPause, dt);
    if (actif) this.hud.suit(this.jeu, dt);
    rendu(this, t / 1000);
    requestAnimationFrame((t2) => this.boucle(t2));
  }
}
