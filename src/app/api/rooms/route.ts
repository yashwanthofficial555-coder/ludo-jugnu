import { ApiError, enforceRateLimit, errorResponse, readJson, requirePlayer } from "@/lib/server/players";
import { createRoom, quickMatch } from "@/lib/server/rooms";

export async function POST(request: Request) {
  try {
    enforceRateLimit(request, "room-create", 20);
    const player = await requirePlayer(request);
    const body = await readJson(request);
    const mode = body.mode;
    const capacity = Number(body.capacity);
    if (mode !== "classic" && mode !== "quick" && mode !== "power" && mode !== "team") throw new ApiError("Unknown game mode");
    if (![2, 3, 4].includes(capacity)) throw new ApiError("Rooms take 2 to 4 players");
    if (mode === "team" && capacity !== 4) throw new ApiError("Teams mode needs 4 players");
    const code =
      body.kind === "quick" ? await quickMatch(player, mode, capacity) : await createRoom(player, mode, capacity);
    return Response.json({ code });
  } catch (error) {
    return errorResponse(error);
  }
}
