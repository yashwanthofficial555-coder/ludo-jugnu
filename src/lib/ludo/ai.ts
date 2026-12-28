import { ROCKET_SQUARES, SAFE_SQUARES, SHIELD_SQUARES } from "./board";
import { FINISHED, LAST_TRACK, absSquare, controlledPlayer, isTeammate, movableTokens, moveToken } from "./engine";
import type { Difficulty, GameState } from "./types";

/** Number of rival tokens that could hit `progress` of player `me` on their next roll. */
function threats(state: GameState, me: number, progress: number) {
  if (progress < 0 || progress > LAST_TRACK) return 0;
  const square = absSquare(state.players[me].color, progress);
  if (SAFE_SQUARES.has(square)) return 0;
  // A pair is protected.
  if (state.players[me].tokens.filter((p) => p === progress).length > 1) return 0;
  let count = 0;
  state.players.forEach((other, pi) => {
    if (pi === me || isTeammate(state, me, pi)) return;
    for (const p of other.tokens) {
      if (p < 0 || p > LAST_TRACK) continue;
      const dist = (square - absSquare(other.color, p) + 52) % 52;
      if (dist >= 1 && dist <= 6 && p + dist <= LAST_TRACK) count++;
    }
  });
  return count;
}

function scoreMove(state: GameState, token: number, difficulty: Difficulty) {
  const me = controlledPlayer(state);
  const next = moveToken(state, token);
  const before = state.players[me].tokens[token];
  const after = next.players[me].tokens[token];
  let score = 0;

  state.players.forEach((other, pi) => {
    if (pi === me) return;
    other.tokens.forEach((p, i) => {
      if (p >= 0 && next.players[pi].tokens[i] === -1) score += 70 + p;
    });
  });

  if (after === FINISHED) score += 90;
  if (before === -1) score += 55;
  if (before <= LAST_TRACK && after > LAST_TRACK) score += 40;

  const shielded = next.players[me].shields[token];
  const dangerBefore = state.players[me].shields[token] ? 0 : threats(state, me, before);
  const dangerAfter = shielded ? 0 : threats(next, me, after);
  if (dangerAfter > 0) score -= 22 + after * 0.8;
  if (dangerBefore > 0 && dangerAfter === 0) score += 18 + before * 0.6;

  if (after >= 0 && after <= LAST_TRACK) {
    const square = absSquare(state.players[me].color, after);
    if (SAFE_SQUARES.has(square)) score += 18;
    if (state.mode === "power" && (ROCKET_SQUARES.has(square) || SHIELD_SQUARES.has(square))) score += 8;
    if (difficulty === "hard") {
      // Prefer lurking just behind rivals.
      state.players.forEach((other, pi) => {
        if (pi === me || isTeammate(state, me, pi)) return;
        for (const p of other.tokens) {
          if (p < 0 || p > LAST_TRACK) continue;
          const dist = (absSquare(other.color, p) - square + 52) % 52;
          if (dist >= 1 && dist <= 6) score += 7;
        }
      });
      // Don't abandon a protected safe square without reason.
      if (before >= 0 && before <= LAST_TRACK && SAFE_SQUARES.has(absSquare(state.players[me].color, before))) {
        score -= 6;
      }
    }
  }
  if (shielded) score += 20;
  return score + Math.max(after, 0) * 0.25;
}

export function chooseToken(state: GameState, difficulty: Difficulty = "medium"): number {
  const movable = movableTokens(state);
  if (movable.length <= 1) return movable[0] ?? 0;
  if (difficulty === "easy" && Math.random() < 0.65) {
    return movable[Math.floor(Math.random() * movable.length)];
  }
  const noise = difficulty === "hard" ? 1 : difficulty === "medium" ? 18 : 35;
  let best = movable[0];
  let bestScore = -Infinity;
  for (const token of movable) {
    const s = scoreMove(state, token, difficulty) + Math.random() * noise;
    if (s > bestScore) {
      bestScore = s;
      best = token;
    }
  }
  return best;
}
