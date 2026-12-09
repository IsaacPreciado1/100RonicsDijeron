import { Component, computed, inject, signal } from '@angular/core';
import { DataService } from '../core/data.service';
import * as L from '../core/game-logic';
import { GameState, Juego, TEAM_NAMES, Team } from '../core/models';
import { SyncService } from '../core/sync.service';
import { Stage } from '../shared/stage';
import { Txt } from '../shared/txt';

/** Control del host (/ipad). Aplica las reglas y manda el estado a la pantalla. */
@Component({
  selector: 'app-ipad',
  imports: [Stage, Txt],
  templateUrl: './ipad.html',
  styleUrl: './ipad.scss',
})
export class Ipad {
  private readonly sync = inject(SyncService);
  private readonly dataSvc = inject(DataService);

  readonly teamNames = TEAM_NAMES;
  readonly teams: Team[] = [0, 1];
  readonly strikeSlots = [0, 1, 2];

  readonly connected = this.sync.connected;
  readonly ready = this.sync.ready;
  readonly dataError = this.dataSvc.error;
  readonly juegos = computed(() => this.dataSvc.data()?.juegos ?? []);

  readonly state = computed<GameState>(() => this.sync.state() ?? L.initialState());
  readonly juego = computed<Juego | undefined>(() => this.juegos()[this.state().juego]);
  readonly ronda = computed(() => this.juego()?.rondas[this.state().ronda]);
  readonly mult = computed(() => L.multiplicador(this.ronda(), this.state().ronda));
  readonly totalRondas = computed(() => this.juego()?.rondas.length ?? 0);

  readonly barStep = computed(() => {
    const n = this.ronda()?.respuestas.length ?? 5;
    return Math.min(87.6, 440 / Math.max(n, 1));
  });

  readonly editing = signal(false);

  readonly hint = computed(() => {
    const s = this.state();
    if (s.roundOver) {
      return s.answers.some((a) => a === 'hidden')
        ? 'Ronda terminada · toca respuestas para mostrarlas (sin puntos)'
        : 'Ronda terminada';
    }
    if (s.steal !== null) return `ROBO · ${TEAM_NAMES[s.steal]} tiene una oportunidad`;
    if (s.turn === null) return 'Toca el equipo que tiene el turno';
    return `Turno de ${TEAM_NAMES[s.turn]} · toca la respuesta correcta o una X`;
  });

  readonly nextLabel = computed(() => {
    const s = this.state();
    if (s.screen === 'tablero' && !s.roundOver) return 'Terminar ronda';
    if (s.screen === 'tablero' && s.ronda < this.totalRondas() - 1) return 'Siguiente ronda';
    if (s.screen === 'tablero') return 'Resultado final';
    return '';
  });

  readonly finalWinner = computed(() => {
    const [a, b] = this.state().scores;
    return a === b ? null : a > b ? 0 : 1;
  });

  constructor() {
    this.sync.connect();
  }

  private apply(fn: (s: GameState) => GameState): void {
    this.sync.publish(fn(this.state()));
  }

  // ----- Inicio -----
  selectJuego(i: number): void {
    this.apply((s) => L.selectJuego(s, i));
  }
  comenzarJuego(): void {
    if (!this.juego()) return;
    this.apply((s) => L.comenzarJuego(s));
  }

  // ----- Ronda -----
  comenzarRonda(): void {
    const j = this.juego();
    if (j) this.apply((s) => L.comenzarRonda(s, j));
  }

  // ----- Tablero -----
  setTurn(t: Team): void {
    this.apply((s) => L.setTurn(s, t));
  }
  tapAnswer(i: number): void {
    const j = this.juego();
    if (!j) return;
    if (this.editing()) return;
    this.apply((s) => L.reveal(s, j, i));
  }
  strike(t: Team, k: number): void {
    this.apply((s) => L.strike(s, t, k));
  }
  siguiente(): void {
    const j = this.juego();
    if (!j) return;
    const s = this.state();
    if (s.screen === 'tablero' && !s.roundOver && s.answers.some((a) => a === 'hidden')) {
      if (!confirm('¿Terminar la ronda ahora?')) return;
    }
    this.apply((st) => L.siguiente(st, j));
  }
  toggleBanner(): void {
    this.apply((s) => L.toggleBanner(s));
  }

  // ----- Final -----
  nuevoJuego(): void {
    const next = Math.min(this.state().juego + 1, Math.max(0, this.juegos().length - 1));
    this.apply((s) => L.goToInicio(s, next));
  }

  // ----- Edición -----
  adjust(t: Team, d: number): void {
    this.apply((s) => L.adjustScore(s, t, d));
  }
  setScore(t: Team, ev: Event): void {
    const v = Number((ev.target as HTMLInputElement).value);
    this.apply((s) => L.setScore(s, t, v));
  }
  setStrikes(t: Team, v: number): void {
    this.apply((s) => L.setStrikes(s, t, v));
  }
  hideAnswer(i: number): void {
    const j = this.juego();
    if (j) this.apply((s) => L.hideAnswer(s, j, i));
  }
  reopenRound(): void {
    this.apply((s) => L.reopenRound(s));
  }
  volverInicio(): void {
    if (!confirm('¿Volver al inicio? Se pierde el marcador de este juego.')) return;
    this.editing.set(false);
    this.apply((s) => L.goToInicio(s, s.juego));
  }
  reiniciarRonda(): void {
    if (!confirm('¿Reiniciar esta ronda? Se quitan los puntos ganados en ella.')) return;
    this.editing.set(false);
    this.apply((s) => L.restartRound(s));
  }
}
