"use client";

import { useEffect, useState } from "react";
import { MODE_LABEL } from "@/components/game/GameScreen";
import { COLOR_INFO } from "@/lib/ludo/board";
import type { Color } from "@/lib/ludo/types";
import type { RoomView } from "@/lib/online/types";

export default function Lobby({
  view,
  skew,
  busy,
  onStart,
  onJoin,
  onLeave,
}: {
  view: RoomView;
  skew: number;
  busy: boolean;
  onStart: () => void;
  onJoin: () => void;
  onLeave: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  const wait = view.autoStartAt ? Math.max(0, Math.ceil((view.autoStartAt + skew - now) / 1000)) : null;
  const colors: Color[] = view.capacity === 2 ? [0, 2] : view.capacity === 3 ? [0, 1, 2] : [0, 1, 2, 3];
  const full = view.seats.length >= view.capacity;

  const invite = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Ludo Jugnu", text: `Play Ludo with me! Room ${view.code}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // share sheet dismissed, or clipboard blocked
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-6">
      <button onClick={onLeave} className="chip mb-4 self-start">
        ← Leave
      </button>
      <div className="sheet text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-indigo-300">
          {view.isPublic ? "Quick match" : "Private room"} · {MODE_LABEL[view.mode]} · {view.capacity} players
        </p>
        {view.isPublic ? (
          <h1 className="font-display mt-2 text-3xl font-extrabold text-amber-200">
            Finding players<span className="dots">…</span>
          </h1>
        ) : (
          <>
            <h1 className="font-display mt-2 text-5xl font-extrabold tracking-[0.2em] text-amber-200">{view.code}</h1>
            <button onClick={invite} className="btn-secondary mt-3 w-full">
              {copied ? "✅ Link copied" : "🔗 Invite friends"}
            </button>
          </>
        )}

        <ul className="my-5 space-y-2 text-left">
          {colors.map((color) => {
            const seat = view.seats.find((s) => s.color === color);
            return (
              <li key={color} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
                <span
                  className="grid h-10 w-10 place-items-center rounded-full border-[3px] bg-[#1b1440] text-xl"
                  style={{ borderColor: COLOR_INFO[color].main }}
                >
                  {seat?.avatar ?? ""}
                </span>
                <span className={`flex-1 truncate font-bold ${seat ? "" : "text-indigo-300/70"}`}>
                  {seat ? `${seat.name}${seat.isMe ? " (you)" : ""}` : "Waiting…"}
                </span>
                {view.mode === "team" && <span className="text-xs font-bold text-indigo-300">Team {color % 2 ? "B" : "A"}</span>}
                {seat?.isHost && !view.isPublic && <span className="text-xs font-bold text-amber-300">HOST</span>}
                {seat && !seat.online && <span className="text-xs text-rose-300">away</span>}
              </li>
            );
          })}
        </ul>

        {view.myColor === null ? (
          <button className="btn-primary w-full" onClick={onJoin} disabled={busy || full}>
            {full ? "Room is full" : "Join this room"}
          </button>
        ) : view.isPublic ? (
          <p className="text-sm text-indigo-200">
            {wait ? `Computer players fill empty seats in ${wait}s` : "Starting the game…"}
          </p>
        ) : view.isHost ? (
          <button className="btn-primary w-full" onClick={onStart} disabled={busy}>
            {full ? "Start game" : "Start now (computer fills empty seats)"}
          </button>
        ) : (
          <p className="text-sm text-indigo-200">Waiting for the host to start…</p>
        )}
      </div>
    </main>
  );
}
