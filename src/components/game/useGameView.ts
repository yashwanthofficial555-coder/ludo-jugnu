"use client";

import { useEffect, useRef, useState } from "react";
import { FINISHED } from "@/lib/ludo/engine";
import type { GameState } from "@/lib/ludo/types";
import { sfx } from "@/lib/sound";

export const ROLL_MS = 650;
const STEP_MS = 135;

const encode = (rows: number[][]) => rows.map((r) => r.join(",")).join("|");
const decode = (key: string) => key.split("|").map((r) => r.split(",").map(Number));

/**
 * Turns authoritative game state into an animated view: the dice tumbles first,
 * then tokens hop square by square, then captured tokens fly home.
 */
export function useGameView(game: GameState) {
  const [shown, setShown] = useState(() => game.players.map((p) => [...p.tokens]));
  const [settledRoll, setSettledRoll] = useState(game.rollId);
  const targetKey = encode(game.players.map((p) => p.tokens));
  const shownKey = encode(shown);
  const rolling = settledRoll !== game.rollId;
  const animating = targetKey !== shownKey;

  useEffect(() => {
    if (!rolling) return;
    sfx.dice();
    const timer = setTimeout(() => setSettledRoll(game.rollId), ROLL_MS);
    return () => clearTimeout(timer);
  }, [rolling, game.rollId]);

  useEffect(() => {
    if (rolling || shownKey === targetKey) return;
    const timer = setTimeout(() => {
      const target = decode(targetKey);
      const current = decode(shownKey);
      let stepping = false;
      const next = current.map((row, p) =>
        row.map((cur, t) => {
          if (target[p][t] <= cur) return cur;
          stepping = true;
          return cur === -1 ? 0 : cur + 1;
        }),
      );
      setShown(stepping ? next : target);
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [rolling, shownKey, targetKey]);

  const previous = useRef(shownKey);
  useEffect(() => {
    if (previous.current === shownKey) return;
    const before = decode(previous.current).flat();
    const after = decode(shownKey).flat();
    previous.current = shownKey;
    if (after.some((v, i) => v === -1 && before[i] >= 0)) {
      sfx.capture();
      navigator.vibrate?.(120);
    } else if (after.some((v, i) => v === FINISHED && before[i] !== FINISHED)) {
      sfx.home();
    } else if (after.some((v, i) => v > before[i])) {
      sfx.hop();
    }
  }, [shownKey]);

  const busy = rolling || animating;
  const lastHeard = useRef(game.nextEventId - 1);
  useEffect(() => {
    if (busy) return;
    const fresh = game.events.filter((e) => e.id > lastHeard.current);
    if (!fresh.length) return;
    lastHeard.current = fresh[fresh.length - 1].id;
    if (fresh.some((e) => e.kind === "over")) sfx.win();
    else if (fresh.some((e) => e.kind === "rocket" || e.kind === "shield")) sfx.power();
  }, [busy, game.events]);

  return { shown, rolling, busy };
}

export type GameView = ReturnType<typeof useGameView>;
