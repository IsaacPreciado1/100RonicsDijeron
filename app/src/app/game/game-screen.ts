import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { DataService } from '../core/data.service';
import { initialState, multiplicador } from '../core/game-logic';
import { AnswerState, GameState, TEAM_NAMES, Team } from '../core/models';
import { SoundService } from '../core/sound.service';
import { SyncService } from '../core/sync.service';
import { CountUp } from '../shared/count-up';
import { Stage } from '../shared/stage';
import { Txt } from '../shared/txt';

/** Pantalla que se proyecta (/game). Solo dibuja el estado que manda el iPad. */
@Component({
  selector: 'app-game-screen',
  imports: [Stage, CountUp, Txt],
  templateUrl: './game-screen.html',
  styleUrl: './game-screen.scss',
})
export class GameScreen {
  private readonly sync = inject(SyncService);
  private readonly sound = inject(SoundService);
  private readonly dataSvc = inject(DataService);

  readonly teamNames = TEAM_NAMES;
  readonly teams: Team[] = [0, 1];
  readonly strikeSlots = [0, 1, 2];

  readonly connected = this.sync.connected;
  readonly dataError = this.dataSvc.error;
  /** /game?auto salta el aviso de "haz clic" (útil si Chrome ya permite el audio). */
  readonly started = signal(new URLSearchParams(location.search).has('auto'));

  readonly state = computed<GameState>(() => this.sync.state() ?? initialState());
  readonly juego = computed(() => this.dataSvc.data()?.juegos[this.state().juego]);
  readonly ronda = computed(() => this.juego()?.rondas[this.state().ronda]);
  readonly mult = computed(() => multiplicador(this.ronda(), this.state().ronda));

  /** Separación vertical de las barras: la del diseño con 5 o menos, más apretadas si hay más. */
  readonly barStep = computed(() => {
    const n = this.ronda()?.respuestas.length ?? 5;
    return Math.min(134.54, 790 / Math.max(n, 1));
  });

  readonly winnerTeam = computed(() => {
    const [a, b] = this.state().scores;
    return a === b ? null : a > b ? 0 : 1;
  });

  readonly bannerSrc = computed(() => {
    const s = this.state();
    if (s.roundWinner === null) return '';
    const r = Math.min(3, s.ronda + 1);
    return `assets/img/ganador-r${r}-e${s.roundWinner + 1}.png`;
  });

  // ----- Efectos visuales -----
  /** Respuestas que ya estaban reveladas al cargar la página: no se animan. */
  readonly preRevealed = new Set<string>();
  readonly strikeOverlay = signal<{ id: number; count: number } | null>(null);
  readonly teamBackOverlay = signal(0);
  readonly bannerReady = signal(true);

  private lastFxId: number | null = null;
  private lastAnswers: AnswerState[] = [];
  private lastScreen: string | null = null;
  private timers: ReturnType<typeof setTimeout>[] = [];

  readonly confetti = Array.from({ length: 90 }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 4,
    duration: 3 + Math.random() * 3,
    color: ['#ffd23f', '#ff3cac', '#3cf0ff', '#ffffff', '#ff8a00'][i % 5],
    size: 12 + Math.random() * 14,
    rotate: Math.random() * 360,
  }));

  constructor() {
    this.sync.connect();

    effect(() => {
      const s = this.state();
      const ready = this.sync.ready();
      untracked(() => this.onState(s, ready));
    });
  }

  start(): void {
    this.started.set(true);
    this.sound.preload();
    document.documentElement.requestFullscreen?.().catch(() => {});
  }

  private onState(s: GameState, ready: boolean): void {
    if (!ready) return;

    // Primera vez: solo memorizar, sin efectos.
    if (this.lastFxId === null) {
      this.lastFxId = s.fx?.id ?? 0;
      this.lastAnswers = [...s.answers];
      this.lastScreen = s.screen;
      s.answers.forEach((a, i) => {
        if (a !== 'hidden') this.preRevealed.add(`${s.juego}-${s.ronda}-${i}`);
      });
      return;
    }

    // Respuestas nuevas
    const newlyGuessed = s.answers.some(
      (a, i) => a === 'guessed' && this.lastAnswers[i] !== 'guessed',
    );
    const newlyShown = s.answers.some((a, i) => a === 'shown' && this.lastAnswers[i] !== 'shown');
    if (newlyGuessed) this.sound.play('reveal');
    else if (newlyShown) this.sound.play('reveal');
    this.lastAnswers = [...s.answers];

    // Cambio de pantalla
    if (s.screen !== this.lastScreen) {
      if (s.screen === 'ronda') this.sound.play('intro');
      this.lastScreen = s.screen;
    }

    // Efectos puntuales
    const fx = s.fx;
    if (fx && fx.id !== this.lastFxId) {
      this.lastFxId = fx.id;
      this.runFx(fx.kind, fx.count ?? 0);
    }
  }

  private runFx(kind: string, count: number): void {
    switch (kind) {
      case 'strike':
        this.showStrikes(count);
        break;
      case 'teamback':
        this.showStrikes(count);
        this.later(1500, () => {
          this.sound.play('teamback');
          this.teamBackOverlay.set(Date.now());
        });
        this.later(5000, () => this.teamBackOverlay.set(0));
        break;
      case 'ganador': {
        // count = 1 → falló el robo: primero la X, luego el banner.
        if (count) this.showStrikes(1);
        const delay = count ? 1700 : 1200;
        this.bannerReady.set(false);
        this.later(delay, () => {
          this.bannerReady.set(true);
          if (this.state().showBanner) this.sound.play('ganador');
        });
        break;
      }
      case 'final':
        this.sound.play('final');
        break;
    }
  }

  private showStrikes(count: number): void {
    this.sound.play('strike');
    const id = Date.now();
    this.strikeOverlay.set({ id, count: Math.max(1, count) });
    this.later(1400, () => {
      if (this.strikeOverlay()?.id === id) this.strikeOverlay.set(null);
    });
  }

  private later(ms: number, fn: () => void): void {
    this.timers.push(setTimeout(fn, ms));
  }

  range(n: number): number[] {
    return Array.from({ length: n }, (_, i) => i);
  }
}
