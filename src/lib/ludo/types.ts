export type Mode = "classic" | "quick" | "power" | "team";
export type Difficulty = "easy" | "medium" | "hard";
/** 0 = Ruby (top-left), 1 = Emerald (top-right), 2 = Marigold (bottom-right), 3 = Sapphire (bottom-left) */
export type Color = 0 | 1 | 2 | 3;

export interface PlayerSetup {
  color: Color;
  name: string;
  avatar: string;
  isBot: boolean;
  difficulty?: Difficulty;
}

export interface PlayerState extends PlayerSetup {
  /** -1 = in yard, 0..50 = shared track (relative to own start), 51..55 = home lane, 56 = home */
  tokens: number[];
  shields: boolean[];
  captures: number;
}

export type EventKind =
  | "roll"
  | "release"
  | "move"
  | "capture"
  | "home"
  | "nomove"
  | "forfeit"
  | "finish"
  | "rocket"
  | "shield"
  | "over";

export interface GameEvent {
  id: number;
  kind: EventKind;
  player: number;
  value?: number;
  victim?: number;
}

export interface GameState {
  id: string;
  mode: Mode;
  players: PlayerState[];
  /** index into players whose turn it is */
  turn: number;
  /** index of the player who performed the most recent action */
  actor: number;
  phase: "roll" | "move" | "over";
  dice: number | null;
  lastRoll: number | null;
  rollId: number;
  sixes: number;
  /** player indexes in finishing order */
  rankings: number[];
  events: GameEvent[];
  nextEventId: number;
}
