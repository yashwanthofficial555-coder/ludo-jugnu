import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { players } from "@/db/schema";
import { AVATARS } from "@/lib/online/types";

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status });
  console.error(error);
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 16_384) throw new ApiError("Request body is too large", 413);
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 16_384) {
      throw new ApiError("Request body is too large", 413);
    }
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new ApiError("Request body must be a JSON object");
    }
    return body as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("Invalid request body");
  }
}

// Best-effort per-process protection. Use an edge/WAF or shared rate-limit store
// for multi-instance/serverless production deployments.
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
export function enforceRateLimit(request: Request, bucket: string, limit = 60, windowMs = 60_000) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = forwarded || request.headers.get("x-real-ip") || "unknown";
  const key = `${bucket}:${address}`;
  const now = Date.now();
  let entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs };
    rateBuckets.set(key, entry);
  }
  entry.count += 1;
  if (entry.count > limit) {
    throw new ApiError("Too many requests. Please wait and try again.", 429);
  }
  if (rateBuckets.size > 5_000) {
    for (const [k, value] of rateBuckets) {
      if (value.resetAt <= now) rateBuckets.delete(k);
    }
    while (rateBuckets.size > 5_000) {
      const oldest = rateBuckets.keys().next().value;
      if (oldest === undefined) break;
      rateBuckets.delete(oldest);
    }
  }
}

const hash = (secret: string) => createHash("sha256").update(secret).digest("hex");

export function cleanProfile(body: Record<string, unknown>) {
  const name = String(body.name ?? "")
    .replace(/[\u0000-\u001f\u007f<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 16);
  if (!name) throw new ApiError("Please enter a name");
  const avatar = AVATARS.includes(String(body.avatar)) ? String(body.avatar) : AVATARS[0];
  return { name, avatar };
}

export async function authenticate(request: Request) {
  const id = request.headers.get("x-player-id") ?? "";
  const secret = request.headers.get("x-player-secret") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id) || !secret) return null;
  const [player] = await db.select().from(players).where(eq(players.id, id)).limit(1);
  if (!player) return null;
  const a = Buffer.from(player.secretHash);
  const b = Buffer.from(hash(secret));
  return a.length === b.length && timingSafeEqual(a, b) ? player : null;
}

export async function requirePlayer(request: Request) {
  const player = await authenticate(request);
  if (!player) throw new ApiError("Your profile has expired", 401);
  return player;
}

export async function createPlayer(name: string, avatar: string) {
  const secret = randomBytes(24).toString("hex");
  const [player] = await db
    .insert(players)
    .values({ name, avatar, secretHash: hash(secret) })
    .returning({ id: players.id });
  return { id: player.id, secret, name, avatar };
}
