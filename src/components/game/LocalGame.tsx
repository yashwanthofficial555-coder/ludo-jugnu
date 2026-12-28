"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { loadLocalGame, randomDie, saveLocalGame } from "@/lib/local";
import { chooseToken } from "@/lib/ludo/ai";
import { createGame, isForcedMove, movableTokens, moveToken, rollDice } from "@/lib/ludo/engine";
import type { Color, GameState } from "@/lib/ludo/types";
import { useSettings } from "@/lib/settings";
import GameScreen, { MODE_LABEL } from "./GameScreen";
import { useGameView } from "./useGameView";

function Match({ initial, onRematch }: { initial: GameState; onRematch: (game: GameState) => void }) {
  const router = useRouter();
  const [settings] = useSettings();
  const [game, setGame] = useState(initial);
  const view = useGameView(game);
  const current = game.players[game.turn];
  const humans = game.players.filter((p) => !p.isBot);
  const viewer = humans.length === 1 ? humans[0].color : 3;
  const myTurn = !view.busy && !current.isBot && game.phase !== "over";
  const movable = myTurn && game.phase === "move" ? movableTokens(game) : [];

  useEffect(() => saveLocalGame(game), [game]);

  // Drive the computer players and auto-play forced moves.
  useEffect(() => {
    if (view.busy || game.phase === "over") return;
    const player = game.players[game.turn];
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (player.isBot) {
      timer = setTimeout(
        () =>
          setGame(
            game.phase === "roll" ? rollDice(game, randomDie()) : moveToken(game, chooseToken(game, player.difficulty)),
          ),
        game.phase === "roll" ? 650 : 450,
      );
    } else if (game.phase === "move" && settings.autoMove) {
      const options = movableTokens(game);
      if (isForcedMove(game, options)) timer = setTimeout(() => setGame(moveToken(game, options[0])), 320);
    }
    return () => clearTimeout(timer);
  }, [game, view.busy, settings.autoMove]);

  const onRoll = useCallback(() => setGame((g) => rollDice(g, randomDie())), []);
  const onMove = useCallback((token: number) => setGame((g) => moveToken(g, token)), []);

  const rematch = () =>
    onRematch(
      createGame(
        game.mode,
        game.players.map(({ color, name, avatar, isBot, difficulty }) => ({ color, name, avatar, isBot, difficulty })),
      ),
    );

  return (
    <GameScreen
      game={game}
      view={view}
      viewer={viewer}
      partner={game.mode === "team" && humans.length === 1 ? (((viewer + 2) % 4) as Color) : undefined}
      canRoll={myTurn && game.phase === "roll"}
      movable={movable}
      onRoll={onRoll}
      onMove={onMove}
      title={`${MODE_LABEL[game.mode]} · ${humans.length === 1 ? "vs CPU" : "Pass & Play"}`}
      onExit={() => router.push("/")}
      resultActions={
        <>
          <button className="btn-primary" onClick={rematch}>
            Play again
          </button>
          <button className="btn-secondary" onClick={() => router.push("/")}>
            Main menu
          </button>
        </>
      }
    />
  );
}

export default function LocalGame() {
  const router = useRouter();
  const [initial, setInitial] = useState<GameState | null>(null);

  useEffect(() => {
    const saved = loadLocalGame();
    if (!saved) router.replace("/");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    else setInitial(saved);
  }, [router]);

  if (!initial) return <p className="grid min-h-dvh place-items-center text-indigo-200">Setting the board…</p>;
  return (
    <Match
      key={initial.id}
      initial={initial}
      onRematch={(game) => {
        saveLocalGame(game);
        setInitial(game);
      }}
    />
  );
}
