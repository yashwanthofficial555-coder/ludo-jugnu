"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { saveLocalGame } from "@/lib/local";
import { COLOR_INFO } from "@/lib/ludo/board";
import { createGame } from "@/lib/ludo/engine";
import type { Color, Difficulty, Mode, PlayerSetup } from "@/lib/ludo/types";
import { api, ensureProfile, loadProfile, saveProfile } from "@/lib/online/client";
import { AVATARS } from "@/lib/online/types";
import { useSettings, type ThemeId } from "@/lib/settings";
import { THEMES } from "@/lib/themes";
import { Field, Segmented } from "./Sheet";

const MODES: { value: Mode; icon: string; label: string; blurb: string }[] = [
  { value: "classic", icon: "🎲", label: "Classic", blurb: "Roll a 6 to start. Bring all 4 tokens home." },
  { value: "quick", icon: "⚡", label: "Quick", blurb: "One token starts out; 1 or 6 releases. First 2 home wins." },
  { value: "power", icon: "🚀", label: "Power", blurb: "Classic plus rocket boosts and shield tiles." },
  { value: "team", icon: "🤝", label: "Teams", blurb: "2 vs 2 with the player opposite. Needs 4 players." },
];

const COLORS: Color[] = [0, 1, 2, 3];

function ModePicker({ value, onChange }: { value: Mode; onChange: (m: Mode) => void }) {
  return (
    <Field label="Game mode">
      <div className="space-y-2">
        {MODES.map((m) => (
          <button
            key={m.value}
            aria-pressed={value === m.value}
            onClick={() => onChange(m.value)}
            className={`flex w-full items-center gap-3 rounded-2xl border-2 px-3 py-2 text-left transition ${
              value === m.value ? "border-amber-300 bg-amber-300/15" : "border-white/10 bg-white/5 hover:bg-white/10"
            }`}
          >
            <span className="text-2xl">{m.icon}</span>
            <span>
              <span className="block font-extrabold">{m.label}</span>
              <span className="block text-xs text-indigo-200">{m.blurb}</span>
            </span>
          </button>
        ))}
      </div>
    </Field>
  );
}

const playerCounts = [2, 3, 4].map((n) => ({ value: n, label: `${n} players` }));

/** Keeps table size and mode compatible: Teams is always four players. */
function useTable(initialSize: number) {
  const [table, setTable] = useState<{ size: number; mode: Mode }>({ size: initialSize, mode: "classic" });
  return {
    ...table,
    setSize: (size: number) => setTable((t) => ({ size, mode: size < 4 && t.mode === "team" ? "classic" : t.mode })),
    setMode: (mode: Mode) => setTable((t) => ({ mode, size: mode === "team" ? 4 : t.size })),
  };
}

export function ComputerSheet() {
  const router = useRouter();
  const { size, mode, setSize, setMode } = useTable(4);
  const opponents = size - 1;
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [color, setColor] = useState<Color>(3);

  const start = () => {
    const me = loadProfile();
    const offsets = opponents === 1 ? [2] : opponents === 2 ? [1, 2] : [1, 2, 3];
    const bots = [
      { name: "Meera", avatar: "🦚" },
      { name: "Kabir", avatar: "🐯" },
      { name: "Zoya", avatar: "🦉" },
    ];
    const setups: PlayerSetup[] = [
      { color, name: me?.name ?? "You", avatar: me?.avatar ?? "🦊", isBot: false },
      ...offsets.map((offset, i) => ({ color: ((color + offset) % 4) as Color, ...bots[i], isBot: true, difficulty })),
    ];
    const game = createGame(mode, setups);
    game.turn = game.actor = game.players.findIndex((p) => !p.isBot);
    saveLocalGame(game);
    router.push("/play");
  };

  return (
    <>
      <Field label="Opponents">
        <Segmented value={opponents} onChange={(n) => setSize(n + 1)} options={[1, 2, 3].map((n) => ({ value: n, label: String(n) }))} />
      </Field>
      <Field label="Difficulty">
        <Segmented
          value={difficulty}
          onChange={setDifficulty}
          options={[
            { value: "easy", label: "Easy" },
            { value: "medium", label: "Medium" },
            { value: "hard", label: "Hard" },
          ]}
        />
      </Field>
      <Field label="Your colour">
        <div className="flex gap-3">
          {COLORS.map((c) => (
            <button
              key={c}
              aria-label={COLOR_INFO[c].name}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              className={`h-11 flex-1 rounded-2xl border-4 transition ${color === c ? "scale-105 border-white" : "border-transparent opacity-60"}`}
              style={{ background: COLOR_INFO[c].main }}
            />
          ))}
        </div>
      </Field>
      <ModePicker value={mode} onChange={setMode} />
      <button className="btn-primary w-full" onClick={start}>
        Start game
      </button>
    </>
  );
}

export function LocalSheet() {
  const router = useRouter();
  const { size: count, mode, setSize: setCount, setMode } = useTable(2);
  const [names, setNames] = useState(["", "", "", ""]);
  const colors: Color[] = count === 2 ? [3, 1] : count === 3 ? [3, 0, 1] : [3, 0, 1, 2];

  const start = () => {
    const setups = colors.map((color, i) => ({
      color,
      name: names[i].trim() || `Player ${i + 1}`,
      avatar: ["🦊", "🐼", "🐸", "🦁"][i],
      isBot: false,
    }));
    const game = createGame(mode, setups);
    game.turn = game.actor = game.players.findIndex((p) => p.color === colors[0]);
    saveLocalGame(game);
    router.push("/play");
  };

  return (
    <>
      <p className="mb-4 text-sm text-indigo-200">Share one screen with friends and family — no internet needed once loaded.</p>
      <Field label="Players">
        <Segmented value={count} onChange={setCount} options={playerCounts} />
      </Field>
      <Field label="Names">
        <div className="space-y-2">
          {colors.map((c, i) => (
            <label key={c} className="flex items-center gap-2">
              <span className="h-8 w-8 shrink-0 rounded-full border-2 border-white/60" style={{ background: COLOR_INFO[c].main }} />
              <input
                className="input"
                maxLength={16}
                placeholder={`Player ${i + 1}`}
                value={names[i]}
                onChange={(e) => setNames(names.map((n, j) => (j === i ? e.target.value : n)))}
              />
            </label>
          ))}
        </div>
      </Field>
      <ModePicker value={mode} onChange={setMode} />
      <button className="btn-primary w-full" onClick={start}>
        Start game
      </button>
    </>
  );
}

function useRoomLauncher() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const launch = async (kind: "quick" | "private", mode: Mode, capacity: number) => {
    setBusy(true);
    setError(null);
    try {
      const profile = await ensureProfile();
      const { code } = await api<{ code: string }>("/api/rooms", { profile, body: { kind, mode, capacity } });
      router.push(`/room/${code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not connect");
      setBusy(false);
    }
  };
  return { busy, error, launch };
}

export function OnlineSheet() {
  const { size: capacity, mode, setSize: setCapacity, setMode } = useTable(4);
  const { busy, error, launch } = useRoomLauncher();
  return (
    <>
      <p className="mb-4 text-sm text-indigo-200">
        Get matched with anyone online. If seats are still empty after 15 seconds, computer players join.
      </p>
      <Field label="Table size">
        <Segmented value={capacity} onChange={setCapacity} options={playerCounts} />
      </Field>
      <ModePicker value={mode} onChange={setMode} />
      {error && <p className="mb-2 text-sm text-rose-300">{error}</p>}
      <button className="btn-primary w-full" disabled={busy} onClick={() => launch("quick", mode, capacity)}>
        {busy ? "Connecting…" : "Find match"}
      </button>
    </>
  );
}

export function FriendsSheet() {
  const router = useRouter();
  const [tab, setTab] = useState<"create" | "join">("create");
  const { size: capacity, mode, setSize: setCapacity, setMode } = useTable(4);
  const [code, setCode] = useState("");
  const { busy, error, launch } = useRoomLauncher();
  return (
    <>
      <Field label="Private room">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "create", label: "Create" },
            { value: "join", label: "Join with code" },
          ]}
        />
      </Field>
      {tab === "create" ? (
        <>
          <Field label="Table size">
            <Segmented value={capacity} onChange={setCapacity} options={playerCounts} />
          </Field>
          <ModePicker value={mode} onChange={setMode} />
          {error && <p className="mb-2 text-sm text-rose-300">{error}</p>}
          <button className="btn-primary w-full" disabled={busy} onClick={() => launch("private", mode, capacity)}>
            {busy ? "Creating…" : "Create room"}
          </button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length === 6) router.push(`/room/${code}`);
          }}
        >
          <input
            className="input mb-3 text-center text-3xl font-extrabold uppercase tracking-[0.3em]"
            placeholder="ABC234"
            aria-label="Room code"
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
          />
          <button className="btn-primary w-full" disabled={code.length !== 6}>
            Join room
          </button>
        </form>
      )}
    </>
  );
}

export interface Stats {
  name: string;
  avatar: string;
  trophies: number;
  gamesPlayed: number;
  wins: number;
  captures: number;
  recent: { id: number; mode: string; place: number; playerCount: number; trophies: number }[];
}

export function ProfileSheet({ stats, onSaved }: { stats: Stats | null; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    const me = loadProfile();
    if (!me) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setName(me.name);
    setAvatar(me.avatar);
  }, []);

  const save = async () => {
    setStatus("Saving…");
    try {
      await saveProfile(name, avatar);
      setStatus("Saved ✓");
      onSaved();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Could not save");
    }
  };

  return (
    <>
      <Field label="Nickname">
        <input className="input" maxLength={16} value={name} placeholder="Your name" onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Avatar">
        <div className="grid grid-cols-6 gap-2">
          {AVATARS.map((a) => (
            <button
              key={a}
              aria-pressed={avatar === a}
              onClick={() => setAvatar(a)}
              className={`aspect-square rounded-2xl text-2xl ${avatar === a ? "bg-amber-300" : "bg-white/10 hover:bg-white/20"}`}
            >
              {a}
            </button>
          ))}
        </div>
      </Field>
      <button className="btn-primary w-full" onClick={save} disabled={!name.trim()}>
        Save profile
      </button>
      {status && <p className="mt-2 text-center text-sm text-indigo-200">{status}</p>}
      {stats && (
        <div className="mt-5">
          <Field label="Online record">
            <div className="grid grid-cols-4 gap-2 text-center">
              {(
                [
                  ["Trophies", stats.trophies],
                  ["Games", stats.gamesPlayed],
                  ["Wins", stats.wins],
                  ["Captures", stats.captures],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="rounded-xl bg-white/5 py-2">
                  <p className="font-display text-xl font-extrabold text-amber-200">{value}</p>
                  <p className="text-[11px] text-indigo-300">{label}</p>
                </div>
              ))}
            </div>
          </Field>
          {stats.recent.length > 0 && (
            <ul className="space-y-1 text-sm">
              {stats.recent.map((m) => (
                <li key={m.id} className="flex justify-between rounded-lg bg-white/5 px-3 py-1.5">
                  <span className="capitalize">
                    {m.mode} · {m.playerCount}P
                  </span>
                  <span>
                    #{m.place} · +{m.trophies} 🏆
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}

export function SettingsSheet() {
  const [settings, update] = useSettings();
  const onOff = [
    { value: "on", label: "On" },
    { value: "off", label: "Off" },
  ];
  return (
    <>
      <Field label="Sound effects">
        <Segmented value={settings.sound ? "on" : "off"} options={onOff} onChange={(v) => update({ sound: v === "on" })} />
      </Field>
      <Field label="Auto-move when there is only one choice">
        <Segmented value={settings.autoMove ? "on" : "off"} options={onOff} onChange={(v) => update({ autoMove: v === "on" })} />
      </Field>
      <Field label="Board style">
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(THEMES) as ThemeId[]).map((id) => (
            <button
              key={id}
              aria-pressed={settings.theme === id}
              onClick={() => update({ theme: id })}
              className={`rounded-2xl border-2 p-2 text-sm font-bold ${settings.theme === id ? "border-amber-300" : "border-white/10"}`}
            >
              <span
                className="mx-auto mb-1 grid h-14 w-14 grid-cols-2 gap-1 rounded-xl p-1.5"
                style={{ background: THEMES[id].frame }}
              >
                {COLORS.map((c) => (
                  <span key={c} className="rounded" style={{ background: c % 2 ? THEMES[id].cell : COLOR_INFO[c].main }} />
                ))}
              </span>
              {THEMES[id].label}
            </button>
          ))}
        </div>
      </Field>
    </>
  );
}
