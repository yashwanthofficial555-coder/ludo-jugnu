# Ludo Jugnu

A festive Ludo web game built with Next.js, PostgreSQL and Drizzle ORM.

## Features

- Vs Computer (Easy / Medium / Hard), Pass & Play (2–4), online quick match, private rooms with invite links
- Modes: Classic, Quick, Power (rocket and shield tiles), Teams (2 vs 2)
- Server-rolled dice, turn timer, computer takeover when players leave, emoji reactions, leaderboard
- Three board styles, synthesised sound effects, keyboard controls

## Requirements

- Node.js 20.9 or newer (Node.js 22 LTS recommended)
- PostgreSQL 14 or newer

## Configure environment

Set `DATABASE_URL` in your deployment provider or a local `.env` file. Do not commit credentials. Example `.env.example`:

```dotenv
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require
DATABASE_POOL_MAX=5
```

For local PostgreSQL, use its local connection URL and omit `sslmode=require` if SSL is not configured.

## Install, migrate and run

```bash
npm install
npx drizzle-kit push
npm run typecheck
npm run lint
npm run build
npm start
```

Run `drizzle-kit push` only after confirming `DATABASE_URL` points to the intended database. Back up production data before schema changes.

## Health check

`GET /api/health` checks database connectivity. Configure your hosting platform to monitor this endpoint.

## Security and production notes

- API requests have basic per-process rate limits and JSON body-size validation. The in-memory limiter is best-effort only; it is not shared across serverless instances or multiple replicas. Put a managed WAF/shared rate limiter (for example, at your hosting/CDN layer) in front of production traffic.
- Use HTTPS, a managed PostgreSQL service, automated backups, and a restricted database role. Keep `DATABASE_URL` private.
- Add and publish a privacy policy explaining that guest nicknames and match statistics are stored.
- Test multiplayer with concurrent clients before launch.
- Search trademarks for “Ludo Jugnu” in target countries and app stores; this project is not legal clearance. Do not use “Ludo King” in the title, keywords, screenshots or ads.

## Originality and licensing

Ludo is a traditional game. This project uses original board/pawn UI and synthesised sound effects, and does not intentionally use another Ludo product's branding or code.

| Asset | Source |
| --- | --- |
| Board, pawns, dice, icon | Drawn in SVG/CSS for this project |
| Home hero illustration | Original project SVG at `public/images/hero.svg` |
| Sound effects | Generated at runtime with the Web Audio API |
| Baloo 2 and Nunito fonts | SIL Open Font License, via Fontsource |
| Emoji | Rendered by the player's own device fonts |

## Code map

- `src/lib/ludo/` — rules engine and computer player, shared by browser and server
- `src/lib/server/rooms.ts` — online rooms, matchmaking, timers, results
- `src/components/` — board, dice, game screens and menus
