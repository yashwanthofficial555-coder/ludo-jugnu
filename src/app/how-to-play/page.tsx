import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "How to play" };

const SECTIONS: { title: string; rules: string[] }[] = [
  {
    title: "The basics",
    rules: [
      "Each player has 4 tokens. Move them clockwise round the board and up your coloured lane into the centre.",
      "Roll a 6 to bring a token out of the yard.",
      "You need the exact number to reach home.",
      "Roll again after a 6, after capturing, or after getting a token home.",
      "Three 6s in a row and you lose your turn.",
    ],
  },
  {
    title: "Capturing and safety",
    rules: [
      "Land on a lone rival to send it back to its yard.",
      "Start squares and ✦ sparkle squares are safe for everyone.",
      "Two tokens of the same colour on one square protect each other.",
    ],
  },
  {
    title: "⚡ Quick mode",
    rules: ["Everyone starts with one token on the board.", "A 1 or a 6 releases a token.", "First to bring 2 tokens home wins."],
  },
  {
    title: "🚀 Power mode",
    rules: [
      "Rocket tiles launch your token 4 extra squares.",
      "Shield tiles protect your token from capture until it next moves.",
      "All Classic rules still apply.",
    ],
  },
  {
    title: "🤝 Teams mode",
    rules: [
      "Four players, two against two. Your partner sits diagonally opposite.",
      "You can't capture your partner.",
      "When all your tokens are home, your dice moves your partner's tokens.",
      "The first team with all 8 tokens home wins.",
    ],
  },
  {
    title: "Online play",
    rules: [
      "You have 25 seconds for each step of your turn, or the game plays it for you.",
      "If someone leaves, a computer player takes their seat.",
      "The server rolls every dice, so nobody can cheat the numbers.",
    ],
  },
  {
    title: "Keyboard",
    rules: ["Press Space to roll.", "Press 1–4 to move a token."],
  },
];

export default function HowToPlayPage() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6">
      <Link href="/" className="chip inline-block">
        ← Menu
      </Link>
      <h1 className="font-display mb-5 mt-4 text-center text-4xl font-extrabold text-amber-200">How to play</h1>
      <div className="space-y-3">
        {SECTIONS.map((s) => (
          <section key={s.title} className="sheet">
            <h2 className="font-display text-xl font-extrabold text-amber-200">{s.title}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-indigo-100">
              {s.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
