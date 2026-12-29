
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Ludo Jugnu",
  description:
    "Learn about Ludo Jugnu, its game modes and online multiplayer features.",
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-12 pt-8">
      <Link href="/" className="chip inline-block">
        ← Back to game
      </Link>

      <div className="sheet mt-6 space-y-6 text-sm leading-7 text-indigo-100">
        <h1 className="font-display text-4xl font-extrabold text-amber-200">
          About Ludo Jugnu
        </h1>

        <p>
          Ludo Jugnu is an online Ludo game designed to bring the enjoyment
          of a classic board game to your browser. Play on your own, enjoy
          a local game with family and friends, or challenge other players
          online.
        </p>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            Our Game Modes
          </h2>

          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Vs Computer:</strong> Play against computer opponents
              with Easy, Medium and Hard skill levels.
            </li>
            <li>
              <strong>Pass &amp; Play:</strong> Enjoy a local game with
              2–4 players using one device.
            </li>
            <li>
              <strong>Online Match:</strong> Find opponents through online
              matchmaking.
            </li>
            <li>
              <strong>Play with Friends:</strong> Create or join private
              rooms using a room code.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            Game Features
          </h2>

          <ul className="list-disc space-y-2 pl-5">
            <li>Classic Ludo gameplay.</li>
            <li>Quick and Power game modes.</li>
            <li>Teams mode for 2-versus-2 play.</li>
            <li>Player profiles and game statistics.</li>
            <li>Leaderboards and in-game reactions.</li>
            <li>Sound and gameplay settings.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            Our Mission
          </h2>
          <p>
            Our goal is to make Ludo enjoyable and accessible through a
            simple gaming experience, different ways to play and features
            that help friends and families connect.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            Independent Project
          </h2>
          <p>
            Ludo Jugnu is an independent game project with its own artwork
            and sounds. It is not affiliated with or endorsed by any other
            Ludo game brand.
          </p>
        </section>

        <div className="flex flex-wrap gap-5 border-t border-white/10 pt-5">
          <Link href="/how-to-play" className="text-amber-200 underline">
            How to Play
          </Link>
          <Link href="/contact" className="text-amber-200 underline">
            Contact Us
          </Link>
          <Link href="/privacy-policy" className="text-amber-200 underline">
            Privacy Policy
          </Link>
        </div>
      </div>
    </main>
  );
}
