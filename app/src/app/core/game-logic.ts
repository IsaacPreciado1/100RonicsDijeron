import { AnswerState, FxKind, GameState, Juego, Ronda, Team } from './models';

// Reglas del juego. Funciones puras: reciben el estado y regresan uno nuevo.
// Solo el iPad las usa; la pantalla nada más dibuja el estado.

export const MAX_STRIKES = 3;

export function initialState(juego = 0): GameState {
  return {
    screen: 'inicio',
    juego,
    ronda: 0,
    scores: [0, 0],
    roundScores: [0, 0],
    turn: null,
    strikes: [0, 0],
    answers: [],
    answerTeam: [],
    steal: null,
    roundOver: false,
    roundWinner: null,
    showBanner: false,
    fx: null,
  };
}

export function multiplicador(ronda: Ronda | undefined, index: number): number {
  return ronda?.multiplicador ?? index + 1;
}

const other = (t: Team): Team => (t === 0 ? 1 : 0);

function clone(s: GameState): GameState {
  return structuredClone(s);
}

function withFx(s: GameState, kind: FxKind, count?: number): GameState {
  s.fx = { kind, id: (s.fx?.id ?? 0) + 1, count };
  return s;
}

function startRound(s: GameState, ronda: Ronda | undefined): void {
  const n = ronda?.respuestas.length ?? 0;
  s.roundScores = [0, 0];
  s.turn = null;
  s.strikes = [0, 0];
  s.answers = Array<AnswerState>(n).fill('hidden');
  s.answerTeam = Array<Team | null>(n).fill(null);
  s.steal = null;
  s.roundOver = false;
  s.roundWinner = null;
  s.showBanner = false;
}

/** Termina la ronda: todos los puntos de la ronda se van al ganador. */
function endRound(s: GameState, winner: Team | null): GameState {
  if (winner !== null) {
    const loser = other(winner);
    const moved = s.roundScores[loser];
    s.scores[loser] -= moved;
    s.scores[winner] += moved;
    s.roundScores[winner] += moved;
    s.roundScores[loser] = 0;
  }
  s.roundOver = true;
  s.roundWinner = winner;
  s.steal = null;
  s.showBanner = winner !== null;
  return withFx(s, 'ganador');
}

// ---------- Acciones del host ----------

export function selectJuego(state: GameState, juego: number): GameState {
  const s = clone(state);
  s.juego = juego;
  return s;
}

/** COMENZAR en la pantalla de inicio: arranca el juego elegido desde la ronda 1. */
export function comenzarJuego(state: GameState): GameState {
  const s = initialState(state.juego);
  s.screen = 'ronda';
  s.fx = state.fx;
  return s;
}

/** COMENZAR en la pantalla de "Ronda N": muestra el tablero. */
export function comenzarRonda(state: GameState, juego: Juego): GameState {
  const s = clone(state);
  startRound(s, juego.rondas[s.ronda]);
  s.screen = 'tablero';
  return s;
}

export function setTurn(state: GameState, team: Team): GameState {
  const s = clone(state);
  if (s.roundOver || s.steal !== null) return s;
  s.turn = s.turn === team ? null : team;
  return s;
}

/** Tocar una respuesta. */
export function reveal(state: GameState, juego: Juego, i: number): GameState {
  const s = clone(state);
  if (s.answers[i] !== 'hidden') return s;

  // Ronda terminada: el host revela las que faltaron, sin puntos.
  if (s.roundOver) {
    s.answers[i] = 'shown';
    s.showBanner = false;
    return withFx(s, 'shown');
  }

  if (s.turn === null) return s; // primero hay que elegir equipo en turno

  const ronda = juego.rondas[s.ronda];
  const pts = ronda.respuestas[i].puntos * multiplicador(ronda, s.ronda);
  const team = s.turn;
  s.answers[i] = 'guessed';
  s.answerTeam[i] = team;
  s.scores[team] += pts;
  s.roundScores[team] += pts;
  withFx(s, 'reveal');

  // Robo exitoso
  if (s.steal !== null && team === s.steal) {
    return endRound(s, team);
  }
  // Se adivinaron todas
  if (s.answers.every((a) => a !== 'hidden')) {
    return endRound(s, team);
  }
  return s;
}

/** Tocar uno de los botones X de un equipo. */
export function strike(state: GameState, team: Team, index: number): GameState {
  const s = clone(state);
  if (s.roundOver) return s;

  // Tocar una X ya marcada la quita (corrección).
  if (index < s.strikes[team]) {
    s.strikes[team] = index;
    return s;
  }
  if (s.strikes[team] >= MAX_STRIKES) return s;

  s.strikes[team] += 1;

  // Falló el robo: la ronda es del otro equipo.
  if (s.steal !== null && team === s.steal) {
    s.turn = other(team);
    endRound(s, other(team));
    // count = 1: la pantalla muestra la X antes del banner de ganador.
    s.fx!.count = 1;
    return s;
  }

  // Tercer strike del equipo en turno: TEAM BACK, el otro equipo intenta robar.
  if (s.strikes[team] >= MAX_STRIKES && s.turn === team && s.steal === null) {
    s.steal = other(team);
    s.turn = other(team);
    return withFx(s, 'teamback', s.strikes[team]);
  }

  return withFx(s, 'strike', s.strikes[team]);
}

/** SIGUIENTE */
export function siguiente(state: GameState, juego: Juego): GameState {
  const s = clone(state);
  if (s.screen === 'tablero' && !s.roundOver) {
    // El host da por terminada la ronda: gana el equipo en turno
    // (o el que lleve más puntos en la ronda).
    let winner: Team | null = s.turn;
    if (winner === null) {
      if (s.roundScores[0] > s.roundScores[1]) winner = 0;
      else if (s.roundScores[1] > s.roundScores[0]) winner = 1;
    }
    return endRound(s, winner);
  }
  if (s.screen === 'tablero' && s.roundOver) {
    if (s.ronda < juego.rondas.length - 1) {
      s.ronda += 1;
      s.screen = 'ronda';
      s.showBanner = false;
      return s;
    }
    s.screen = 'final';
    s.showBanner = false;
    return withFx(s, 'final');
  }
  return s;
}

export function toggleBanner(state: GameState): GameState {
  const s = clone(state);
  if (s.roundWinner === null) return s;
  s.showBanner = !s.showBanner;
  return s;
}

// ---------- Edición (lápiz) ----------

export function adjustScore(state: GameState, team: Team, delta: number): GameState {
  const s = clone(state);
  s.scores[team] = Math.max(0, s.scores[team] + delta);
  return s;
}

export function setScore(state: GameState, team: Team, value: number): GameState {
  const s = clone(state);
  s.scores[team] = Math.max(0, Math.round(value) || 0);
  return s;
}

export function setStrikes(state: GameState, team: Team, value: number): GameState {
  const s = clone(state);
  s.strikes[team] = Math.min(MAX_STRIKES, Math.max(0, value));
  return s;
}

/** Vuelve a ocultar una respuesta y quita los puntos que había sumado. */
export function hideAnswer(state: GameState, juego: Juego, i: number): GameState {
  const s = clone(state);
  const st = s.answers[i];
  if (st === 'hidden') return s;
  if (st === 'guessed') {
    const ronda = juego.rondas[s.ronda];
    const pts = ronda.respuestas[i].puntos * multiplicador(ronda, s.ronda);
    // Si la ronda ya terminó, los puntos están con el ganador.
    const team = s.roundOver ? s.roundWinner : s.answerTeam[i];
    if (team !== null && team !== undefined) {
      s.scores[team] = Math.max(0, s.scores[team] - pts);
      s.roundScores[team] = Math.max(0, s.roundScores[team] - pts);
    }
  }
  s.answers[i] = 'hidden';
  s.answerTeam[i] = null;
  return s;
}

/** Cancela el robo / reabre la ronda (por si se marcó algo por error). */
export function reopenRound(state: GameState): GameState {
  const s = clone(state);
  s.roundOver = false;
  s.roundWinner = null;
  s.showBanner = false;
  s.steal = null;
  return s;
}

/** Regresa a la pantalla "Ronda N" y quita los puntos que se ganaron en esta ronda. */
export function restartRound(state: GameState): GameState {
  const s = clone(state);
  s.scores = [
    Math.max(0, s.scores[0] - s.roundScores[0]),
    Math.max(0, s.scores[1] - s.roundScores[1]),
  ];
  s.roundScores = [0, 0];
  s.screen = 'ronda';
  s.showBanner = false;
  return s;
}

export function goToInicio(state: GameState, juego: number): GameState {
  const s = initialState(juego);
  s.fx = state.fx;
  return s;
}
