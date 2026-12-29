
import "@fontsource/baloo-2/700.css";
import "@fontsource/baloo-2/800.css";
import "@fontsource-variable/nunito";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Ludo Jugnu — Roll, race and glow",
    template: "%s · Ludo Jugnu",
  },
  description:
    "A festive Ludo game: play the computer, pass and play, or challenge friends online.",
  other: {
    "google-adsense-account": "ca-pub-1063610373157845",
  },
};

export const viewport: Viewport = {
  themeColor: "#140d33",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1063610373157845"
          crossOrigin="anonymous"
        />
      </head>
      <body className="antialiased">
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          {Array.from({ length: 22 }, (_, i) => (
            <span
              key={i}
              className="firefly"
              style={{
                left: `${(i * 47 + 7) % 100}%`,
                top: `${(i * 29 + 13) % 100}%`,
                animationDelay: `${-(i % 11) * 1.3}s`,
                animationDuration: `${9 + (i % 6) * 2}s`,
              }}
            />
          ))}
        </div>
        {children}
      </body>
    </html>
  );
}
