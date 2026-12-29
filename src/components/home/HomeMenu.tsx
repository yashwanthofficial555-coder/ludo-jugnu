
"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { loadLocalGame } from "@/lib/local";
import { api, loadProfile } from "@/lib/online/client";
import Sheet from "./Sheet";
import { ComputerSheet, FriendsSheet, LocalSheet, OnlineSheet, ProfileSheet, SettingsSheet, type Stats } from "./Sheets";

type Panel = "computer" | "local" | "online" | "friends" | "profile" | "settings";

const TITLES: Record<Panel, string> = {
  computer: "Vs Computer",
  local: "Pass & Play",
  online: "Online Match",
  friends: "Play with Friends",
  profile: "Your Profile",
  settings: "Settings",
};

const TILES: { id: Panel; icon: string; blurb: string; gradient: string }[] = [
  { id: "computer", icon: "🤖", blurb: "3 skill levels", gradient: "from-[#2f7bea] to-[#1d3f8f]" },
  { id: "local", icon: "👨‍👩‍👧", blurb: "2–4 on one screen", gradient: "from-[#1fa463] to-[#0b5c39]" },
  { id: "online", icon: "🌍", blurb: "Quick matchmaking", gradient: "from-[#e5484d] to-[#8d1730]" },
  { id: "friends", icon: "🔑", blurb: "Private room code", gradient: "from-[#f5a50a] to-[#a14d00]" },
];

export default function HomeMenu() {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [me, setMe] = useState<{ name: string; avatar: string } | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [canResume, setCanResume] = useState(false);
  const close = useCallback(() => setPanel(null), []);

  const refresh = useCallback(() => {
    const profile = loadProfile();
    setMe(profile);
    if (profile) api<Stats>("/api/player", { profile }).then(setStats, () => setStats(null));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    refresh();
    const saved = loadLocalGame();
    setCanResume(!!saved && saved.phase !== "over" && saved.rollId > 0);
  }, [refresh]);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-10 pt-4">
      <header className="flex items-center justify-between gap-2">
        <button onClick={() => setPanel("profile")} className="chip flex min-w-0 items-center gap-2 py-1">
          <span className="text-xl">{me?.avatar ?? "🙂"}</span>
          <span className="max-w-28 truncate">{me?.name ?? "Set up profile"}</span>
          {stats && <span className="text-amber-300">🏆 {stats.trophies}</span>}
        </button>
        <button onClick={() => setPanel("settings")} className="chip" aria-label="Settings">
          ⚙️ Settings
        </button>
      </header>

      <div className="mt-6 grid items-center gap-8 lg:grid-cols-2">
        <section className="text-center">
          <h1 className="font-display text-6xl font-extrabold leading-none sm:text-7xl">
            <span className="logo-text">Ludo Jugnu</span>
          </h1>
          <p className="mt-2 text-lg font-bold text-indigo-200">Roll, race and glow ✨</p>
          <div className="relative mt-5 aspect-video overflow-hidden rounded-3xl border-2 border-amber-300/50 shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
            <Image
              src="/images/hero.webp"
              alt="Four colourful pawns and a rolling dice on a lantern-lit board surrounded by fireflies"
              fill
              priority
              sizes="(min-width: 1024px) 480px, 100vw"
              className="object-cover"
            />
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          {canResume && (
            <Link href="/play" className="btn-primary mb-3 block w-full text-center">
              ▶ Resume your game
            </Link>
          )}
          <div className="grid grid-cols-2 gap-3">
            {TILES.map((tile) => (
              <button
                key={tile.id}
                onClick={() => setPanel(tile.id)}
                className={`tile bg-gradient-to-br ${tile.gradient}`}
              >
                <span className="text-4xl drop-shadow">{tile.icon}</span>
                <span className="font-display mt-2 text-xl font-extrabold leading-tight">{TITLES[tile.id]}</span>
                <span className="text-xs font-bold text-white/80">{tile.blurb}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Link href="/leaderboard" className="btn-secondary text-center">
              🏆 Leaderboard
            </Link>
            <Link href="/how-to-play" className="btn-secondary text-center">
              📖 How to play
            </Link>
          </div>
        </section>
      </div>

      <footer className="mt-10 border-t border-white/10 pt-5 text-center text-xs text-indigo-300/70">
        <p>
          
        </p>

        <nav className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-3">
          <Link href="/about" className="underline hover:text-amber-200">
            About Us
          </Link>
          <Link href="/how-to-play" className="underline hover:text-amber-200">
            How to Play
          </Link>
          <Link href="/privacy-policy" className="underline hover:text-amber-200">
            Privacy Policy
          </Link>
          <Link href="/contact" className="underline hover:text-amber-200">
            Contact Us
          </Link>
        </nav>
      </footer>

      {panel && (
        <Sheet title={TITLES[panel]} onClose={close}>
          {panel === "computer" && <ComputerSheet />}
          {panel === "local" && <LocalSheet />}
          {panel === "online" && <OnlineSheet />}
          {panel === "friends" && <FriendsSheet />}
          {panel === "profile" && <ProfileSheet stats={stats} onSaved={refresh} />}
          {panel === "settings" && <SettingsSheet />}
        </Sheet>
      )}
    </main>
  );
}
