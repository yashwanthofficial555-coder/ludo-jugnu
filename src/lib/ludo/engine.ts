import {
  ROCKET_BOOST,
  ROCKET_SQUARES,
  SAFE_SQUARES,
  SHIELD_SQUARES,
  START_INDEX,
} from "./board";
import type { Color, EventKind, GameState, Mode, PlayerSetup } from "./types";

export const FINISHED = 56;
export const LAST_TRACK = 50;

export const goalFor = (mode: Mode) => (mode === "quick" ? 2 : 4);

export const canRelease = (mode: Mode, dice: number) => dice === 6 || (mode === "quick" && dice === 1);

export const absSquare = (color: Color, progress: number) => (START_INDEX[color] + progress) % 52;

export function createGame(mode: Mode, setups: PlayerSetup[]): GameState {
  const players = [...setups]
    .sort((a, b) => a.color - b.color)
    .map((s) => ({
      ...s,
      // Quick mode starts with one token already on the track.
      tokens: mode === "quick" ? [0, -1, -1, -1] : [-1, -1, -1, -1],
      shields: [false, false, false, false],
      captures: 0,
    }));
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    mode,
    players,
    turn: 0,
    actor: 0,
    phase: "roll",
    dice: null,
    lastRoll: null,
    rollId: 0,
    sixes: 0,
    rankings: [],
    events: [],
    nextEventId: 1,
  };
}

export function tokensHome(state: GameState, player: number) {
  return state.players[player].tokens.filter((t) => t === FINISHED).length;
}

export function hasFinished(state: GameState, player: number) {
  return tokensHome(state, player) >= goalFor(state.mode);
}

/** In team games opposite colours are partners. */
export function isTeammate(state: GameState, a: number, b: number) {
  return state.mode === "team" && a !== b && (state.players[a].color + 2) % 4 === state.players[b].color;
}

/** Whose tokens the current roll moves: once you're done in a team game, you help your partner. */
export function controlledPlayer(state: GameState) {
  if (state.mode !== "team" || !hasFinished(state, state.turn)) return state.turn;
  const partner = state.players.findIndex((_, i) => isTeammate(state, state.turn, i));
  return partner < 0 ? state.turn : partner;
}

export function movableTokens(state: GameState, dice: number | null = state.dice): number[] {
  if (dice === null || state.phase === "over") return [];
  const out: number[] = [];
  state.players[controlledPlayer(state)].tokens.forEach((p, i) => {
    if (p === -1) {
      if (canRelease(state.mode, dice)) out.push(i);
    } else if (p !== FINISHED && p + dice <= FINISHED) {
      out.push(i);
    }
  });
  return out;
}

/** True when every legal choice leads to the same result, so it can be auto-played. */
export function isForcedMove(state: GameState, movable: number[]) {
  if (movable.length === 0) return false;
  const player = state.players[controlledPlayer(state)];
  const first = movable[0];
  return movable.every(
    (i) => player.tokens[i] === player.tokens[first] && player.shields[i] === player.shields[first],
  );
}

function pushEvent(state: GameState, kind: EventKind, player: number, extra: { value?: number; victim?: number } = {}) {
  state.events.push({ id: state.nextEventId++, kind, player, ...extra });
  if (state.events.length > 8) state.events.splice(0, state.events.length - 8);
}

function passTurn(state: GameState) {
  state.sixes = 0;
  state.dice = null;
  state.phase = "roll";
  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const next = (state.turn + step) % n;
    // Finished players keep rolling in team games, to help their partner.
    if (state.mode === "team" || !hasFinished(state, next)) {
      state.turn = next;
      return;
    }
  }
}

function rollAgain(state: GameState) {
  state.dice = null;
  state.phase = "roll";
}

export function rollDice(prev: GameState, value: number): GameState {
  if (prev.phase !== "roll") return prev;
  const state = structuredClone(prev);
  const me = state.turn;
  state.actor = me;
  state.rollId += 1;
  state.lastRoll = value;
  state.dice = value;
  state.sixes = value === 6 ? state.sixes + 1 : 0;
  pushEvent(state, "roll", me, { value });

  if (state.sixes >= 3) {
    pushEvent(state, "forfeit", me);
    passTurn(state);
    return state;
  }

  state.phase = "move";
  if (movableTokens(state).length === 0) {
    pushEvent(state, "nomove", me, { value });
    if (value === 6) rollAgain(state);
    else passTurn(state);
  }
  return state;
}

/** Capture any lone, unshielded rival tokens on the square the mover just landed on. */
function resolveCapture(state: GameState, me: number, progress: number) {
  if (progress < 0 || progress > LAST_TRACK) return false;
  const square = absSquare(state.players[me].color, progress);
  if (SAFE_SQUARES.has(square)) return false;
  let captured = false;
  state.players.forEach((other, pi) => {
    if (pi === me || isTeammate(state, me, pi)) return;
    const here = other.tokens
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p >= 0 && p <= LAST_TRACK && absSquare(other.color, p) === square);
    // Two tokens of the same colour form a protected pair.
    if (here.length !== 1) return;
    const { i } = here[0];
    if (other.shields[i]) return;
    other.tokens[i] = -1;
    state.players[me].captures += 1;
    captured = true;
    pushEvent(state, "capture", me, { victim: pi });
  });
  return captured;
}

function finishGameIfDone(state: GameState) {
  const unfinished = state.players.map((_, i) => i).filter((i) => !hasFinished(state, i));
  const humans = state.players.map((p, i) => ({ p, i })).filter(({ p }) => !p.isBot);
  const humansDone = humans.length > 0 && humans.every(({ i }) => hasFinished(state, i));
  if (unfinished.length > 1 && !humansDone) return false;

  const score = (i: number) => state.players[i].tokens.reduce((sum, p) => sum + p + 1, 0);
  unfinished.sort((a, b) => tokensHome(state, b) - tokensHome(state, a) || score(b) - score(a));
  state.rankings.push(...unfinished);
  state.phase = "over";
  state.dice = null;
  pushEvent(state, "over", state.rankings[0]);
  return true;
}

export function moveToken(prev: GameState, token: number): GameState {
  if (prev.phase !== "move" || !movableTokens(prev).includes(token)) return prev;
  const state = structuredClone(prev);
  const me = controlledPlayer(state);
  const player = state.players[me];
  const dice = state.dice as number;
  state.actor = state.turn;

  const from = player.tokens[token];
  let to = from === -1 ? 0 : from + dice;
  player.tokens[token] = to;
  player.shields[token] = false;
  pushEvent(state, from === -1 ? "release" : "move", me, { value: dice });

  let captured = resolveCapture(state, me, to);

  if (state.mode === "power" && from !== -1 && to <= LAST_TRACK) {
    const square = absSquare(player.color, to);
    if (ROCKET_SQUARES.has(square)) {
      to += ROCKET_BOOST;
      player.tokens[token] = to;
      pushEvent(state, "rocket", me);
      captured = resolveCapture(state, me, to) || captured;
    } else if (SHIELD_SQUARES.has(square)) {
      player.shields[token] = true;
      pushEvent(state, "shield", me);
    }
  }

  const reachedHome = to === FINISHED;
  if (reachedHome) pushEvent(state, "home", me);

  if (reachedHome && state.mode === "team" && hasFinished(state, me)) {
    pushEvent(state, "finish", me, { value: 1 });
    const partner = state.players.findIndex((_, i) => isTeammate(state, me, i));
    if (hasFinished(state, partner)) {
      // Winners first, then the other team.
      const losers = state.players.map((_, i) => i).filter((i) => i !== me && i !== partner);
      state.rankings = [me, partner, ...losers];
      state.phase = "over";
      state.dice = null;
      pushEvent(state, "over", me);
      return state;
    }
  } else if (reachedHome && hasFinished(state, me)) {
    state.rankings.push(me);
    pushEvent(state, "finish", me, { value: state.rankings.length });
    if (!finishGameIfDone(state)) passTurn(state);
    return state;
  }

  if (dice === 6 || captured || reachedHome) rollAgain(state);
  else passTurn(state);
  return state;
}
