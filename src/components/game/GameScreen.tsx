"use client";

import { useEffect, useState, type ReactNode } from "react";
import { COLOR_INFO } from "@/lib/ludo/board";
import { controlledPlayer, goalFor, tokensHome } from "@/lib/ludo/engine";
import type { Color, GameEvent, GameState } from "@/lib/ludo/types";
import { useSettings, type ThemeId } from "@/lib/settings";
import { THEMES } from "@/lib/themes";
import Board from "./Board";
import Dice from "./Dice";
import type { GameView } from "./useGameView";

export const MODE_LABEL = { classic: "Classic", quick: "Quick", power: "Power", team: "Teams" } as const;
const PLACE = ["1st", "2nd", "3rd", "4th"];

function describe(game: GameState, e: GameEvent) {
  const name = game.players[e.player]?.name ?? "Player";
  switch (e.kind) {
    case "roll":
      return `${name} rolled ${e.value}`;
    case "release":
      return `${name} brought a token out`;
    case "move":
      return `${name} moved ${e.value}`;
    case "capture":
      return `💥 ${name} sent ${game.players[e.victim ?? 0]?.name} back to the yard!`;
    case "home":
      return `🏠 ${name} got a token home!`;
    case "nomove":
      return `${name} rolled ${e.value} — no move`;
    case "forfeit":
      return `😬 Three sixes! ${name} loses the turn`;
    case "finish":
      return game.mode === "team" ? `🏁 ${name} has all tokens home` : `🏆 ${name} finished ${PLACE[(e.value ?? 1) - 1]}`;
    case "rocket":
      return `🚀 Rocket boost for ${name}!`;
    case "shield":
      return `🛡️ ${name}'s token is shielded`;
    case "over":
      return "Game over!";
  }
}

export interface Timer {
  endsAt: number;
  total: number;
}

function TimerRing({ timer, color }: { timer: Timer; color: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const fraction = Math.max(0, Math.min(1, (timer.endsAt - now) / timer.total));
  return (
    <span
      className="absolute -inset-1 rounded-full"
      style={{ background: `conic-gradient(${fraction < 0.3 ? "#ff5470" : "#fde68a"} ${fraction * 360}deg, ${color}55 0deg)` }}
    />
  );
}

interface Props {
  game: GameState;
  view: GameView;
  viewer: Color;
  canRoll: boolean;
  movable: number[];
  waiting?: boolean;
  onRoll: () => void;
  onMove: (token: number) => void;
  title: string;
  exitLabel?: string;
  onExit: () => void;
  timer?: Timer | null;
  bubbles?: Partial<Record<Color, string>>;
  offline?: Color[];
  /** colour of the local player's team partner */
  partner?: Color;
  footer?: ReactNode;
  resultActions: ReactNode;
  resultNote?: ReactNode;
}

export default function GameScreen(props: Props) {
  const { game, view, viewer, canRoll, movable, onRoll, onMove } = props;
  const [settings, update] = useSettings();
  const [hideResult, setHideResult] = useState(false);
  const theme = THEMES[settings.theme];
  const turns = (3 - viewer + 4) % 4;
  const active = view.busy ? game.actor : game.turn;
  const over = game.phase === "over" && !view.busy;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "BUTTON") return;
      if (e.code === "Space" && canRoll) {
        e.preventDefault();
        onRoll();
      }
      const n = Number(e.key);
      if (n >= 1 && n <= 4 && movable.includes(n - 1)) onMove(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canRoll, movable, onRoll, onMove]);

  const lastEvent = game.events[game.events.length - 1];
  const message = view.rolling
    ? `${game.players[game.actor].name} is rolling…`
    : view.busy
      ? " "
      : canRoll
        ? `${lastEvent ? `${describe(game, lastEvent)} · ` : ""}${game.players[game.turn].name}, tap the dice`
        : movable.length > 0
          ? controlledPlayer(game) === game.turn
            ? `Rolled ${game.dice} — tap a glowing token`
            : `Rolled ${game.dice} — move your partner's token`
          : lastEvent
            ? describe(game, lastEvent)
            : "Let the game begin!";

  // Screen corners, clockwise from top-left, after rotating the board for the viewer.
  const corner = (position: number) => game.players.findIndex((p) => (p.color + turns) % 4 === position);

  const panel = (position: number) => {
    const index = corner(position);
    const right = position === 1 || position === 2;
    if (index < 0) return <div className="flex-1" />;
    const player = game.players[index];
    const info = COLOR_INFO[player.color];
    const isActive = index === active && game.phase !== "over";
    const home = tokensHome(game, index);
    const place = game.rankings.indexOf(index);
    const bubble = props.bubbles?.[player.color];
    return (
      <div
        className={`relative flex h-16 min-w-0 flex-1 items-center gap-1.5 rounded-2xl border px-2 transition sm:h-[76px] sm:gap-2 ${right ? "flex-row-reverse text-right" : ""}`}
        style={{
          borderColor: isActive ? info.light : "rgba(255,255,255,0.08)",
          background: isActive ? `${info.main}38` : "rgba(255,255,255,0.05)",
          boxShadow: isActive ? `0 0 22px ${info.main}66` : "none",
        }}
      >
        {bubble && (
          <span className={`bubble absolute -top-7 z-20 whitespace-nowrap rounded-full bg-white px-3 py-1 text-sm font-bold text-slate-900 shadow-lg ${right ? "right-2" : "left-2"}`}>
            {bubble}
          </span>
        )}
        <div className="relative shrink-0">
          {isActive && props.timer && <TimerRing timer={props.timer} color={info.main} />}
          <span
            className="relative grid h-9 w-9 place-items-center rounded-full border-[3px] bg-[#1b1440] text-lg sm:h-12 sm:w-12 sm:text-2xl"
            style={{ borderColor: info.main }}
          >
            {player.avatar}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-extrabold leading-tight sm:text-sm">{player.name}</p>
          <div className={`mt-1 flex items-center gap-1 ${right ? "justify-end" : ""}`} aria-label={`${home} of ${goalFor(game.mode)} tokens home`}>
            {place >= 0 ? (
              <span className="text-xs font-bold text-amber-300">🏆 {PLACE[place]}</span>
            ) : (
              Array.from({ length: goalFor(game.mode) }, (_, i) => (
                <span key={i} className="h-2 w-2 rounded-full" style={{ background: i < home ? info.light : "rgba(255,255,255,0.2)" }} />
              ))
            )}
            {props.partner === player.color && <span className="ml-1 text-[10px] font-bold text-amber-200">🤝 partner</span>}
            {props.offline?.includes(player.color) && <span className="ml-1 text-[10px] text-rose-300">offline</span>}
          </div>
        </div>
        {isActive && (
          <div className="grid h-[52px] w-[50px] shrink-0 place-items-center sm:h-16 sm:w-16">
            <Dice
              value={game.lastRoll ?? 6}
              rollId={game.rollId}
              size={38}
              ready={canRoll}
              waiting={props.waiting}
              onRoll={onRoll}
            />
          </div>
        )}
      </div>
    );
  };

  const themeIds = Object.keys(THEMES) as ThemeId[];

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center px-2 py-2">
      <header className="flex w-full items-center justify-between gap-2">
        <button onClick={props.onExit} className="chip">
          ← {props.exitLabel ?? "Menu"}
        </button>
        <p className="font-display truncate text-base font-bold text-amber-200 sm:text-lg">{props.title}</p>
        <div className="flex gap-1.5">
          <button className="chip" onClick={() => update({ sound: !settings.sound })} aria-label="Toggle sound">
            {settings.sound ? "🔊" : "🔇"}
          </button>
          <button
            className="chip"
            onClick={() => update({ theme: themeIds[(themeIds.indexOf(settings.theme) + 1) % themeIds.length] })}
            aria-label="Change board theme"
            title={`Board: ${theme.label}`}
          >
            🎨
          </button>
        </div>
      </header>

      <div className="flex w-full flex-1 flex-col items-center justify-center">
        <div className="game-grid">
          <div className="flex min-w-0 [grid-area:tl]">{panel(0)}</div>
          <div className="flex min-w-0 [grid-area:tr]">{panel(1)}</div>
          <div className="aspect-square w-full drop-shadow-[0_18px_40px_rgba(0,0,0,0.55)] [grid-area:board]">
            <Board
              game={game}
              shown={view.shown}
              theme={theme}
              turns={turns}
              activePlayer={active}
              owner={controlledPlayer(game)}
              movable={movable}
              onToken={onMove}
            />
          </div>
          <div className="flex min-w-0 [grid-area:bl]">{panel(3)}</div>
          <div className="flex min-w-0 [grid-area:br]">{panel(2)}</div>
          <p aria-live="polite" className="min-h-6 text-center text-sm font-bold text-indigo-100 [grid-area:msg]">
            {message}
          </p>
          <div className="min-w-0 [grid-area:foot]">{props.footer}</div>
        </div>
      </div>

      {over && !hideResult && (
        <div className="fixed inset-0 z-40 grid place-items-center overflow-hidden bg-[#08051c]/80 p-4 backdrop-blur-sm">
          {Array.from({ length: 36 }, (_, i) => (
            <span
              key={i}
              className="confetti"
              style={{
                left: `${(i * 97) % 100}%`,
                background: COLOR_INFO[(i % 4) as Color].main,
                animationDelay: `${(i % 12) * 0.2}s`,
                animationDuration: `${2.6 + (i % 5) * 0.4}s`,
              }}
            />
          ))}
          <div className="sheet relative w-full max-w-sm text-center">
            <p className="text-5xl">🏆</p>
            <h2 className="font-display mt-1 text-3xl font-extrabold text-amber-200">{game.mode === "team"
                ? `${game.players[game.rankings[0]].name} & ${game.players[game.rankings[1]].name} win!`
                : `${game.players[game.rankings[0]].name} ${game.players[game.rankings[0]].name === "You" ? "win" : "wins"}!`}
            </h2>
            <ol className="my-4 space-y-2 text-left">
              {game.rankings.map((pi, place) => {
                const p = game.players[pi];
                return (
                  <li key={pi} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
                    <span className="w-7 text-lg">{game.mode === "team" ? (place < 2 ? "🥇" : "🥈") : ["🥇", "🥈", "🥉", "4"][place]}</span>
                    <span className="text-xl">{p.avatar}</span>
                    <span className="flex-1 truncate font-bold" style={{ color: COLOR_INFO[p.color].light }}>
                      {p.name}
                    </span>
                    <span className="text-xs text-indigo-200">⚔️ {p.captures}</span>
                  </li>
                );
              })}
            </ol>
            {props.resultNote}
            <div className="flex flex-col gap-2">{props.resultActions}</div>
            <button onClick={() => setHideResult(true)} className="mt-3 text-sm text-indigo-300 underline">
              View board
            </button>
          </div>
        </div>
      )}
      {over && hideResult && (
        <button className="btn-primary fixed bottom-4 z-30" onClick={() => setHideResult(false)}>
          Show results
        </button>
      )}
    </main>
  );
}
