// ---------- Datos (public/data/juegos.json) ----------
export interface Respuesta {
  texto: string;
  puntos: number;
}

export interface Ronda {
  pregunta: string;
  respuestas: Respuesta[];
  /** Opcional. Si no viene, se usa el número de ronda (1, 2, 3). */
  multiplicador?: number;
}

export interface Juego {
  nombre: string;
  rondas: Ronda[];
}

export interface JuegosData {
  juegos: Juego[];
}

// ---------- Estado del juego (lo controla el iPad) ----------
export type Team = 0 | 1;
export type Screen = 'inicio' | 'ronda' | 'tablero' | 'final';
/** hidden: oculta · guessed: adivinada (sumó puntos) · shown: revelada al final sin puntos */
export type AnswerState = 'hidden' | 'guessed' | 'shown';
export type FxKind = 'reveal' | 'strike' | 'teamback' | 'ganador' | 'shown' | 'final';

export interface Fx {
  kind: FxKind;
  /** Contador que cambia en cada efecto para que la pantalla lo dispare una sola vez. */
  id: number;
  /** Cuántas X mostrar (strike). */
  count?: number;
}

export interface GameState {
  screen: Screen;
  juego: number;
  ronda: number;
  scores: [number, number];
  /** Puntos ganados en la ronda actual (ya incluidos en scores). */
  roundScores: [number, number];
  turn: Team | null;
  strikes: [number, number];
  answers: AnswerState[];
  /** Qué equipo se llevó cada respuesta adivinada. */
  answerTeam: (Team | null)[];
  /** Equipo que está intentando robar (después de 3 strikes). */
  steal: Team | null;
  roundOver: boolean;
  roundWinner: Team | null;
  showBanner: boolean;
  fx: Fx | null;
}

export const TEAM_NAMES = ['Equipo 1', 'Equipo 2'] as const;
