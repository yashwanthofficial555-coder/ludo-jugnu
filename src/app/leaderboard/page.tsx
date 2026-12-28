import { desc, gt } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { players } from "@/db/schema";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Leaderboard" };

export default async function LeaderboardPage() {
  const top = await db
    .select({
      name: players.name,
      avatar: players.avatar,
      trophies: players.trophies,
      wins: players.wins,
      games: players.gamesPlayed,
    })
    .from(players)
    .where(gt(players.gamesPlayed, 0))
    .orderBy(desc(players.trophies), desc(players.wins))
    .limit(50);

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6">
      <Link href="/" className="chip inline-block">
        ← Menu
      </Link>
      <h1 className="font-display mt-4 text-center text-4xl font-extrabold text-amber-200">🏆 Leaderboard</h1>
      <p className="mb-5 text-center text-sm text-indigo-200">Trophies are earned in online games.</p>
      {top.length === 0 ? (
        <div className="sheet text-center">
          <p className="text-4xl">🌟</p>
          <p className="mt-2 font-bold">No champions yet. Win an online match to claim the top spot!</p>
        </div>
      ) : (
        <ol className="space-y-2">
          {top.map((p, i) => (
            <li
              key={i}
              className={`flex items-center gap-3 rounded-2xl border px-3 py-2 ${
                i < 3 ? "border-amber-300/50 bg-amber-300/10" : "border-white/10 bg-white/5"
              }`}
            >
              <span className="font-display w-8 text-center text-lg font-extrabold">{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
              <span className="text-2xl">{p.avatar}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-extrabold">{p.name}</span>
                <span className="block text-xs text-indigo-300">
                  {p.wins} wins · {p.games} games
                </span>
              </span>
              <span className="font-display text-xl font-extrabold text-amber-200">{p.trophies}</span>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
