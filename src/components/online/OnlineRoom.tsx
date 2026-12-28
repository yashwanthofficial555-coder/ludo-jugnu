"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import GameScreen from "@/components/game/GameScreen";
import { useGameView } from "@/components/game/useGameView";
import { isForcedMove, movableTokens } from "@/lib/ludo/engine";
import type { Color, GameState } from "@/lib/ludo/types";
import { api, ensureProfile, RequestError, type Profile } from "@/lib/online/client";
import { REACTIONS, type RoomAction, type RoomView } from "@/lib/online/types";
import { useSettings } from "@/lib/settings";
import { sfx } from "@/lib/sound";
import Lobby from "./Lobby";

const POLL_MS = 900;

interface Snapshot {
  view: RoomView;
  /** client clock minus server clock */
  skew: number;
}

function Match({
  view,
  game,
  skew,
  pending,
  act,
  leave,
}: {
  view: RoomView;
  game: GameState;
  skew: number;
  pending: RoomAction["action"] | null;
  act: (action: RoomAction) => void;
  leave: () => void;
}) {
  const [settings] = useSettings();
  const animation = useGameView(game);
  const current = game.players[game.turn];
  const myTurn =
    view.status === "playing" && !animation.busy && !pending && view.myColor === current.color && game.phase !== "over";
  const movable = myTurn && game.phase === "move" ? movableTokens(game) : [];
  const forced = settings.autoMove && movable.length > 0 && isForcedMove(game, movable) ? movable[0] : null;

  useEffect(() => {
    if (forced === null) return;
    const id = setTimeout(() => act({ action: "move", token: forced }), 320);
    return () => clearTimeout(id);
  }, [forced, game.rollId, act]);

  const wasMyTurn = useRef(false);
  useEffect(() => {
    if (myTurn && game.phase === "roll" && !wasMyTurn.current) sfx.turn();
    wasMyTurn.current = myTurn;
  }, [myTurn, game.phase]);

  const bubbles: Partial<Record<Color, string>> = {};
  for (const r of view.reactions) if (view.serverNow - r.at < 4000) bubbles[r.color] = r.text;

  return (
    <GameScreen
      game={game}
      view={animation}
      viewer={view.myColor ?? 3}
      partner={view.mode === "team" && view.myColor !== null ? (((view.myColor + 2) % 4) as Color) : undefined}
      canRoll={myTurn && game.phase === "roll"}
      movable={movable}
      waiting={pending === "roll"}
      onRoll={() => act({ action: "roll" })}
      onMove={(token) => act({ action: "move", token })}
      title={`Room ${view.code}`}
      exitLabel="Leave"
      onExit={leave}
      timer={view.turnEndsAt && !animation.busy ? { endsAt: view.turnEndsAt + skew, total: view.turnMs } : null}
      bubbles={bubbles}
      offline={view.seats.filter((s) => !s.online).map((s) => s.color)}
      footer={
        view.myColor === null ? (
          <p className="text-center text-sm text-indigo-300">👀 You are watching this game</p>
        ) : (
          <div className="reaction-bar flex gap-1.5 overflow-x-auto pb-1">
            {REACTIONS.map((text) => (
              <button key={text} className="chip shrink-0" onClick={() => act({ action: "react", text })}>
                {text}
              </button>
            ))}
          </div>
        )
      }
      resultNote={
        view.myColor !== null && <p className="mb-3 text-sm text-amber-200">Trophies have been added to your profile 🏆</p>
      }
      resultActions={
        <>
          {view.myColor !== null && view.status === "finished" && (
            <button className="btn-primary" onClick={() => act({ action: "rematch" })}>
              Rematch
            </button>
          )}
          <button className="btn-secondary" onClick={leave}>
            Main menu
          </button>
        </>
      }
    />
  );
}

export default function OnlineRoom({ code }: { code: string }) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [pending, setPending] = useState<RoomAction["action"] | null>(null);
  const autoJoined = useRef(false);
  const lastReaction = useRef(0);

  const apply = useCallback((view: RoomView) => {
    // Ignore responses that arrive out of order.
    setSnapshot((s) => (s && view.version < s.view.version ? s : { view, skew: Date.now() - view.serverNow }));
    const newest = view.reactions[view.reactions.length - 1];
    if (newest && newest.id > lastReaction.current) {
      lastReaction.current = newest.id;
      sfx.pop();
    }
  }, []);

  useEffect(() => {
    let alive = true;
    ensureProfile().then(
      (p) => alive && setProfile(p),
      () => alive && setFatal("Could not reach the server. Please refresh."),
    );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!profile || fatal) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const view = await api<RoomView>(`/api/rooms/${code}`, { profile });
        if (!alive) return;
        apply(view);
        setOffline(false);
      } catch (error) {
        if (!alive) return;
        if (error instanceof RequestError && error.status === 404) return setFatal(error.message);
        setOffline(true);
      }
      timer = setTimeout(poll, POLL_MS);
    };
    void poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [profile, code, apply, fatal]);

  const act = useCallback(
    async (action: RoomAction) => {
      if (!profile) return;
      if (action.action !== "react") setPending(action.action);
      try {
        apply(await api<RoomView>(`/api/rooms/${code}`, { profile, body: action }));
      } catch (error) {
        setToast(error instanceof RequestError ? error.message : "Connection problem, try again");
        setTimeout(() => setToast(null), 2500);
      } finally {
        if (action.action !== "react") setPending(null);
      }
    },
    [profile, code, apply],
  );

  const view = snapshot?.view;

  // Opening an invite link joins the room straight away.
  useEffect(() => {
    if (!view || autoJoined.current) return;
    autoJoined.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off join once the room is known
    if (view.myColor === null && view.status === "lobby" && view.seats.length < view.capacity) void act({ action: "join" });
  }, [view, act]);

  const leave = async () => {
    if (view && view.myColor !== null && view.status !== "finished") {
      if (view.status === "playing" && !window.confirm("Leave the game? A computer player will take your seat.")) return;
      await act({ action: "leave" });
    }
    router.push("/");
  };

  if (fatal || (view && view.status === "finished" && !view.game)) {
    return (
      <main className="grid min-h-dvh place-items-center p-4">
        <div className="sheet max-w-sm text-center">
          <p className="text-4xl">🕯️</p>
          <p className="my-3 font-bold">{fatal ?? "This room has closed."}</p>
          <button className="btn-primary w-full" onClick={() => router.push("/")}>
            Main menu
          </button>
        </div>
      </main>
    );
  }

  if (!view || !snapshot) {
    return <p className="grid min-h-dvh place-items-center text-indigo-200">Entering room {code}…</p>;
  }

  return (
    <>
      {(offline || toast) && (
        <p className="fixed left-1/2 top-3 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-rose-600 px-4 py-1.5 text-sm font-bold shadow-lg">
          {toast ?? "Reconnecting…"}
        </p>
      )}
      {view.status === "lobby" || !view.game ? (
        <Lobby
          view={view}
          skew={snapshot.skew}
          busy={pending !== null}
          onStart={() => act({ action: "start" })}
          onJoin={() => act({ action: "join" })}
          onLeave={leave}
        />
      ) : (
        <Match key={view.game.id} view={view} game={view.game} skew={snapshot.skew} pending={pending} act={act} leave={leave} />
      )}
    </>
  );
}
