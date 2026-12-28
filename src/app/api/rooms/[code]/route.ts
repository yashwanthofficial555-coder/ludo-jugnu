import type { RoomAction } from "@/lib/online/types";
import { ApiError, authenticate, enforceRateLimit, errorResponse, readJson, requirePlayer } from "@/lib/server/players";
import { actInRoom, getRoomView } from "@/lib/server/rooms";

type Context = { params: Promise<{ code: string }> };

async function roomCode(context: Context) {
  const code = (await context.params).code.toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) throw new ApiError("Room codes are 6 characters", 404);
  return code;
}

export async function GET(request: Request, context: Context) {
  try {
    enforceRateLimit(request, "room-read", 120);
    const code = await roomCode(context);
    const player = await authenticate(request);
    return Response.json(await getRoomView(code, player?.id ?? null), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    enforceRateLimit(request, "room-action", 45);
    const code = await roomCode(context);
    const player = await requirePlayer(request);
    const body = await readJson(request);
    const action = body.action;
    const valid =
      action === "join" || action === "start" || action === "roll" ||
      action === "leave" || action === "rematch" ||
      (action === "move" && Number.isInteger(body.token) && Number(body.token) >= 0 && Number(body.token) <= 3) ||
      (action === "react" && typeof body.text === "string" && body.text.length <= 32);
    if (!valid) throw new ApiError("Invalid room action");
    return Response.json(await actInRoom(code, player, body as unknown as RoomAction));
  } catch (error) {
    return errorResponse(error);
  }
}
