import type { Color, Difficulty, GameState, Mode } from "../ludo/types";

export const AVATARS = ["🦊", "🐼", "🐯", "🐸", "🦉", "🐙", "🦁", "🐨", "🐵", "🦄", "🐲", "🦚"];
export const REACTIONS = ["👍", "😂", "😮", "😭", "😡", "🔥", "🎉", "Nice move!", "Oops!", "Hurry up!", "Well played"];
export const TURN_MS = 25_000;
export const AFK_TURN_MS = 6_000;
export const QUICK_MATCH_WAIT_MS = 15_000;

export interface Seat {
  color: Color;
  playerId: string | null;
  name: string;
  avatar: string;
  isBot: boolean;
  difficulty: Difficulty;
  lastSeen: number;
  /** consecutive turns that timed out */
  missed: number;
  lastReactAt: number;
}

export interface Reaction {
  id: number;
  color: Color;
  text: string;
  at: number;
}

export interface RoomData {
  hostId: string | null;
  seats: Seat[];
  game: GameState | null;
  reactions: Reaction[];
  nextReactionId: number;
  /** time of the last game action, drives bot pacing and turn timers */
  actionAt: number;
  lobbyAt: number;
  recorded: boolean;
}

export interface SeatView {
  color: Color;
  name: string;
  avatar: string;
  isBot: boolean;
  online: boolean;
  isHost: boolean;
  isMe: boolean;
}

export interface RoomView {
  code: string;
  mode: Mode;
  capacity: number;
  isPublic: boolean;
  status: "lobby" | "playing" | "finished";
  version: number;
  serverNow: number;
  seats: SeatView[];
  myColor: Color | null;
  isHost: boolean;
  game: GameState | null;
  reactions: Reaction[];
  turnEndsAt: number | null;
  turnMs: number;
  autoStartAt: number | null;
}

export type RoomAction =
  | { action: "join" }
  | { action: "start" }
  | { action: "roll" }
  | { action: "move"; token: number }
  | { action: "react"; text: string }
  | { action: "leave" }
  | { action: "rematch" };
