
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Contact Ludo Jugnu for support, feedback and assistance.",
};

export default function ContactPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-12 pt-8">
      <Link href="/" className="chip inline-block">
        ← Back to game
      </Link>

      <div className="sheet mt-6 space-y-6 text-sm leading-7 text-indigo-100">
        <h1 className="font-display text-4xl font-extrabold text-amber-200">
          Contact Us
        </h1>

        <p>
          Welcome to Ludo Jugnu support. We value your feedback and are
          happy to help with questions or problems related to the game.
        </p>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            Player Support
          </h2>
          <p className="mt-2">
            If you experience a technical problem, difficulty joining an
            online match or an issue with your player profile, contact us.
          </p>
          <p className="mt-3">
            <strong>Email:</strong>{" "}
            <span>[yashwanthshetty555@gmail.com]</span>
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            Bug Reports
          </h2>
          <p>
            When reporting a problem, please include:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>A description of the problem.</li>
            <li>Which game mode you were playing.</li>
            <li>Your device and browser, if relevant.</li>
            <li>Steps to reproduce the issue, if possible.</li>
          </ul>
          <p>
            Please do not send passwords or other confidential information.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            Feedback and Suggestions
          </h2>
          <p>
            We welcome suggestions about game features, improvements and
            your overall Ludo Jugnu experience.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            Privacy Questions
          </h2>
          <p>
            For questions about information handling and privacy, please
            read our Privacy Policy.
          </p>
          <Link
            href="/privacy-policy"
            className="text-amber-200 underline"
          >
            Read Privacy Policy
          </Link>
        </section>

        <p className="border-t border-white/10 pt-4 text-xs text-indigo-300">
          Thank you for playing Ludo Jugnu!
        </p>
      </div>
    </main>
  );
}
