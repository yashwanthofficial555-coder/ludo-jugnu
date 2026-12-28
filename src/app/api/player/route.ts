import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { matches, players } from "@/db/schema";
import { authenticate, cleanProfile, createPlayer, enforceRateLimit, errorResponse, readJson, requirePlayer } from "@/lib/server/players";

export async function GET(request: Request) {
  try {
    enforceRateLimit(request, "player-read", 90);
    const player = await requirePlayer(request);
    const recent = await db
      .select({
        id: matches.id,
        mode: matches.mode,
        place: matches.place,
        playerCount: matches.playerCount,
        trophies: matches.trophies,
      })
      .from(matches)
      .where(eq(matches.playerId, player.id))
      .orderBy(desc(matches.createdAt))
      .limit(5);
    const { name, avatar, trophies, gamesPlayed, wins, captures } = player;
    return Response.json({ name, avatar, trophies, gamesPlayed, wins, captures, recent });
  } catch (error) {
    return errorResponse(error);
  }
}

/** Creates a guest profile, or renames the existing one. */
export async function POST(request: Request) {
  try {
    enforceRateLimit(request, "player-write", 10);
    const profile = cleanProfile(await readJson(request));
    const existing = await authenticate(request);
    if (!existing) return Response.json(await createPlayer(profile.name, profile.avatar));
    await db.update(players).set(profile).where(eq(players.id, existing.id));
    return Response.json({ id: existing.id, secret: request.headers.get("x-player-secret"), ...profile });
  } catch (error) {
    return errorResponse(error);
  }
}
