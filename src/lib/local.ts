"use client";

import type { GameState } from "./ludo/types";

const KEY = "jugnu.local";

export function loadLocalGame(): GameState | null {
  try {
    const game = JSON.parse(localStorage.getItem(KEY) ?? "null") as GameState | null;
    return game && Array.isArray(game.players) && Array.isArray(game.events) ? game : null;
  } catch {
    return null;
  }
}

export function saveLocalGame(game: GameState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(game));
  } catch {
    // ignore: resume simply won't be available
  }
}

export function randomDie() {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / 6) * 6;
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return (buf[0] % 6) + 1;
}
