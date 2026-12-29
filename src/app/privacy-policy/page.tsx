
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy for Ludo Jugnu.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-12 pt-8">
      <Link href="/" className="chip inline-block">
        ← Back to game
      </Link>

      <h1 className="font-display mb-2 mt-6 text-4xl font-extrabold text-amber-200">
        Privacy Policy
      </h1>

      <p className="mb-6 text-sm text-indigo-300">
        Last updated: December 29, 2026
      </p>

      <div className="sheet space-y-6 text-sm leading-7 text-indigo-100">
        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            1. Introduction
          </h2>
          <p>
            Welcome to Ludo Jugnu. This Privacy Policy explains how information
            is collected, used and protected when you visit and play our online
            Ludo game at ludo-jugnu.vercel.app.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            2. Information We Collect
          </h2>
          <p>When you use our online features, we may collect or store:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Your player nickname and selected avatar.</li>
            <li>Your player profile identifier.</li>
            <li>Game statistics, including games played, wins and trophies.</li>
            <li>Match information, game modes and private room information.</li>
            <li>Technical information required to operate and protect the service.</li>
          </ul>
          <p>
            Browser storage may also be used to remember your local game
            progress, settings and preferences.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            3. How We Use Information
          </h2>
          <p>Information is used to:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Provide player profiles and game statistics.</li>
            <li>Operate online multiplayer rooms and matchmaking.</li>
            <li>Display leaderboards.</li>
            <li>Remember game preferences and settings.</li>
            <li>Maintain security and prevent misuse of the service.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            4. Cookies and Browser Storage
          </h2>
          <p>
            Ludo Jugnu may use browser local storage and similar technologies
            to remember player settings, preferences and game-related
            information.
          </p>
          <p>
            Third-party services, including advertising providers when enabled,
            may use cookies, web beacons, IP addresses and similar technologies
            to provide and measure advertisements.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            5. Google AdSense and Advertising
          </h2>
          <p>
            We may use Google AdSense to display advertisements on Ludo Jugnu.
            Google and its partners may use cookies or similar technologies
            to serve advertisements, measure advertising performance and
            personalise advertisements where permitted.
          </p>
          <p>
            Google's use of information on websites that use its services is
            explained here:
          </p>
          <a
            href="https://policies.google.com/technologies/partner-sites"
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-200 underline"
          >
            How Google uses information from sites or apps that use its services
          </a>
          <p>
            You can manage personalised advertising settings through:
          </p>
          <a
            href="https://adssettings.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-200 underline"
          >
            Google Ads Settings
          </a>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            6. Third-Party Services
          </h2>
          <p>
            Ludo Jugnu uses third-party infrastructure providers to operate
            the website, database and online game features. These providers
            may process information as necessary to provide their services.
          </p>
          <p>
            The website is hosted through Vercel and online data is stored
            using a hosted database service.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            7. Information Sharing
          </h2>
          <p>
            We do not sell personal information. Information may be processed
            by service providers described in this policy, or disclosed when
            required by applicable law or necessary to protect the service.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            8. Data Security and Retention
          </h2>
          <p>
            We take reasonable measures to protect information used by the
            service. Information may be retained for as long as necessary
            to provide game features, maintain statistics and protect the
            platform.
          </p>
          <p>
            No online service can guarantee absolute security.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            9. Children's Privacy
          </h2>
          <p>
            Ludo Jugnu is intended for a general audience. Children should
            use the service with appropriate parental guidance. If you
            believe a child has provided information that should be removed,
            please contact us.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            10. Changes to This Policy
          </h2>
          <p>
            We may update this Privacy Policy when our services or legal
            requirements change. Updates will be published on this page
            with a revised date.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-amber-200">
            11. Contact Us
          </h2>
          <p>
            For privacy questions or requests, contact:
          </p>
          <Link
            href="/contact"
            className="text-amber-200 underline"
          >
            Contact Ludo Jugnu Support
          </Link>
        </section>
      </div>
    </main>
  );
}

