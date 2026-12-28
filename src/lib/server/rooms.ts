import { randomInt } from "node:crypto";
import { and, asc, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { matches, players, rooms } from "@/db/schema";
import { chooseToken } from "@/lib/ludo/ai";
import { createGame, movableTokens, moveToken, rollDice } from "@/lib/ludo/engine";
import type { Color, Mode } from "@/lib/ludo/types";
import {
  AFK_TURN_MS,
  AVATARS,
  QUICK_MATCH_WAIT_MS,
  REACTIONS,
  TURN_MS,
  type RoomAction,
  type RoomData,
  type RoomView,
  type Seat,
} from "@/lib/online/types";
import { ApiError } from "./players";

type Room = typeof rooms.$inferSelect;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type Identity = { id: string; name: string; avatar: string };

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const BOT_NAMES = ["Chotu", "Meera", "Kabir", "Tara", "Leo", "Zoya", "Niko", "Pari"];

const seatColors = (capacity: number): Color[] => (capacity === 2 ? [0, 2] : capacity === 3 ? [0, 1, 2] : [0, 1, 2, 3]);

function humanSeat(player: Identity, color: Color, now: number): Seat {
  return {
    color,
    playerId: player.id,
    name: player.name,
    avatar: player.avatar,
    isBot: false,
    difficulty: "medium",
    lastSeen: now,
    missed: 0,
    lastReactAt: 0,
  };
}

function addPlayer(room: Room, player: Identity, now: number) {
  const free = seatColors(room.capacity).find((c) => !room.data.seats.some((s) => s.color === c));
  if (free === undefined) throw new ApiError("This room is full", 409);
  room.data.seats.push(humanSeat(player, free, now));
}

function fillWithBots(room: Room, now: number) {
  for (const color of seatColors(room.capacity)) {
    if (room.data.seats.some((s) => s.color === color)) continue;
    const names = BOT_NAMES.filter((n) => !room.data.seats.some((s) => s.name.startsWith(n)));
    room.data.seats.push({
      color,
      playerId: null,
      name: `${names[randomInt(names.length)]} (bot)`,
      avatar: AVATARS[randomInt(AVATARS.length)],
      isBot: true,
      difficulty: "medium",
      lastSeen: now,
      missed: 0,
      lastReactAt: 0,
    });
  }
}

function startGame(room: Room, now: number) {
  fillWithBots(room, now);
  const game = createGame(
    room.mode,
    room.data.seats.map(({ color, name, avatar, isBot, difficulty }) => ({ color, name, avatar, isBot, difficulty })),
  );
  game.turn = game.actor = randomInt(game.players.length);
  room.data.game = game;
  room.data.actionAt = now;
  room.data.recorded = false;
  room.data.seats.forEach((s) => (s.missed = 0));
  room.status = "playing";
}

function reassignHost(data: RoomData) {
  if (data.seats.some((s) => s.playerId === data.hostId && !s.isBot)) return;
  data.hostId = data.seats.find((s) => !s.isBot)?.playerId ?? null;
}

const currentSeat = (data: RoomData) => {
  const game = data.game!;
  return data.seats.find((s) => s.color === game.players[game.turn].color);
};

const turnLimit = (seat: Seat) => (seat.missed >= 2 ? AFK_TURN_MS : TURN_MS);

function heartbeat(room: Room, playerId: string | null, now: number) {
  const seat = room.data.seats.find((s) => !s.isBot && s.playerId === playerId);
  if (!seat || now - seat.lastSeen < 4000) return false;
  seat.lastSeen = now;
  return true;
}

/** Advance anything that is time-driven: matchmaking, bot turns and turn timeouts. */
function tick(room: Room, now: number): boolean {
  const data = room.data;

  if (room.status === "lobby") {
    if (!room.isPublic) return false;
    const before = data.seats.length;
    data.seats = data.seats.filter((s) => s.isBot || now - s.lastSeen < 20_000);
    const changed = before !== data.seats.length;
    if (changed) reassignHost(data);
    if (data.seats.length === 0) {
      room.status = "finished";
      return true;
    }
    if (data.seats.length >= room.capacity || now - data.lobbyAt >= QUICK_MATCH_WAIT_MS) {
      startGame(room, now);
      return true;
    }
    return changed;
  }

  if (room.status !== "playing" || !data.game || data.game.phase === "over") return false;
  let game = data.game;
  const seat = currentSeat(data);
  const elapsed = now - data.actionAt;

  if (!seat || seat.isBot) {
    if (elapsed < (game.phase === "roll" ? 1400 : 950)) return false;
    game =
      game.phase === "roll"
        ? rollDice(game, randomInt(1, 7))
        : moveToken(game, chooseToken(game, seat?.difficulty ?? "medium"));
  } else {
    if (elapsed < turnLimit(seat)) return false;
    // The player ran out of time: play the whole step for them.
    seat.missed += 1;
    const turn = game.turn;
    if (game.phase === "roll") game = rollDice(game, randomInt(1, 7));
    if (game.phase === "move" && game.turn === turn) game = moveToken(game, chooseToken(game, "medium"));
  }

  data.game = game;
  data.actionAt = now;
  return true;
}

async function recordResults(tx: Tx, room: Room) {
  const { data } = room;
  const game = data.game;
  if (!game || game.phase !== "over" || data.recorded) return;
  data.recorded = true;
  room.status = "finished";

  const humans = data.seats.filter((s) => !s.isBot && s.playerId);
  const versus = humans.length > 1;
  for (const seat of humans) {
    const index = game.players.findIndex((p) => p.color === seat.color);
    const rank = game.rankings.indexOf(index) + 1;
    const team = game.mode === "team";
    // Both partners share a team result.
    const place = team ? (rank <= 2 ? 1 : 2) : rank;
    const captures = game.players[index].captures;
    const trophies =
      place === 1 ? (versus ? 30 : 10) : place === 2 && !team && game.players.length > 2 ? (versus ? 12 : 4) : versus ? 3 : 1;

    const updated = await tx
      .update(players)
      .set({
        trophies: sql`${players.trophies} + ${trophies}`,
        gamesPlayed: sql`${players.gamesPlayed} + 1`,
        wins: sql`${players.wins} + ${place === 1 ? 1 : 0}`,
        captures: sql`${players.captures} + ${captures}`,
      })
      .where(eq(players.id, seat.playerId!))
      .returning({ id: players.id });
    if (!updated.length) continue;

    await tx.insert(matches).values({
      playerId: seat.playerId!,
      roomCode: room.code,
      mode: room.mode,
      place,
      playerCount: game.players.length,
      captures,
      trophies,
    });
  }
}

async function save(tx: Tx, room: Room) {
  await recordResults(tx, room);
  room.version += 1;
  await tx
    .update(rooms)
    .set({ status: room.status, data: room.data, version: room.version, updatedAt: new Date() })
    .where(eq(rooms.code, room.code));
}

async function mutateRoom(code: string, change: (room: Room, now: number) => boolean) {
  return db.transaction(async (tx) => {
    const [room] = await tx.select().from(rooms).where(eq(rooms.code, code)).for("update");
    if (!room) throw new ApiError("Room not found. Check the code and try again.", 404);
    if (change(room, Date.now())) await save(tx, room);
    return room;
  });
}

function toView(room: Room, playerId: string | null): RoomView {
  const now = Date.now();
  const { data } = room;
  const mine = data.seats.find((s) => !s.isBot && s.playerId === playerId && playerId !== null);
  let turnEndsAt: number | null = null;
  if (room.status === "playing" && data.game) {
    const seat = currentSeat(data);
    if (seat && !seat.isBot) turnEndsAt = data.actionAt + turnLimit(seat);
  }
  return {
    code: room.code,
    mode: room.mode,
    capacity: room.capacity,
    isPublic: room.isPublic,
    status: room.status,
    version: room.version,
    serverNow: now,
    // Player ids are secrets-adjacent and never leave the server.
    seats: data.seats.map((s) => ({
      color: s.color,
      name: s.name,
      avatar: s.avatar,
      isBot: s.isBot,
      online: s.isBot || now - s.lastSeen < 12_000,
      isHost: !s.isBot && s.playerId === data.hostId,
      isMe: s === mine,
    })),
    myColor: mine?.color ?? null,
    isHost: !!mine && mine.playerId === data.hostId,
    game: data.game,
    reactions: data.reactions.filter((r) => now - r.at < 8000),
    turnEndsAt,
    turnMs: room.status === "playing" && data.game && currentSeat(data) ? turnLimit(currentSeat(data)!) : TURN_MS,
    autoStartAt: room.isPublic && room.status === "lobby" ? data.lobbyAt + QUICK_MATCH_WAIT_MS : null,
  };
}

export async function getRoomView(code: string, playerId: string | null) {
  const [room] = await db.select().from(rooms).where(eq(rooms.code, code)).limit(1);
  if (!room) throw new ApiError("Room not found. Check the code and try again.", 404);
  const step = (r: Room, now: number) => {
    const seen = heartbeat(r, playerId, now);
    return tick(r, now) || seen;
  };
  // Only take the row lock when something actually needs to change.
  if (!step(structuredClone(room), Date.now())) return toView(room, playerId);
  return toView(await mutateRoom(code, step), playerId);
}

export async function actInRoom(code: string, player: Identity, action: RoomAction) {
  const room = await mutateRoom(code, (room, now) => {
    const data = room.data;
    const seat = data.seats.find((s) => !s.isBot && s.playerId === player.id);
    if (seat) seat.lastSeen = now;

    if (action.action === "join") {
      if (seat) return true;
      if (room.status !== "lobby") throw new ApiError("This game has already started", 409);
      addPlayer(room, player, now);
      reassignHost(data);
      return true;
    }
    if (!seat) throw new ApiError("You are not in this room", 403);

    switch (action.action) {
      case "start":
        if (data.hostId !== player.id) throw new ApiError("Only the host can start", 403);
        if (room.status !== "lobby") return false;
        startGame(room, now);
        return true;

      case "roll":
      case "move": {
        const game = data.game;
        if (room.status !== "playing" || !game || game.players[game.turn].color !== seat.color) {
          throw new ApiError("It is not your turn", 409);
        }
        if (action.action === "roll") {
          if (game.phase !== "roll") throw new ApiError("You already rolled", 409);
          data.game = rollDice(game, randomInt(1, 7));
        } else {
          if (game.phase !== "move" || !movableTokens(game).includes(action.token)) {
            throw new ApiError("That token cannot move", 409);
          }
          data.game = moveToken(game, action.token);
        }
        seat.missed = 0;
        data.actionAt = now;
        return true;
      }

      case "react":
        if (!REACTIONS.includes(action.text)) throw new ApiError("Unknown reaction");
        if (now - seat.lastReactAt < 1500) return false;
        seat.lastReactAt = now;
        data.reactions = [
          ...data.reactions.slice(-7),
          { id: data.nextReactionId++, color: seat.color, text: action.text, at: now },
        ];
        return true;

      case "leave": {
        if (room.status === "playing" && data.game) {
          const game = data.game;
          const inGame = game.players.find((p) => p.color === seat.color)!;
          seat.isBot = inGame.isBot = true;
          seat.playerId = null;
          seat.name = inGame.name = `${seat.name} (bot)`;
          if (data.seats.every((s) => s.isBot)) room.status = "finished";
        } else {
          data.seats = data.seats.filter((s) => s !== seat);
          if (data.seats.every((s) => s.isBot) && room.status === "lobby") room.status = "finished";
        }
        reassignHost(data);
        return true;
      }

      case "rematch":
        if (room.status !== "finished") return false;
        data.seats = data.seats.filter((s) => !s.isBot && now - s.lastSeen < 15_000);
        data.game = null;
        data.reactions = [];
        data.lobbyAt = now;
        room.status = "lobby";
        reassignHost(data);
        return true;

      default:
        throw new ApiError("Unknown action");
    }
  });
  return toView(room, player.id);
}

const newCode = () => Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");

async function insertRoom(tx: Tx, player: Identity, mode: Mode, capacity: number, isPublic: boolean) {
  const now = Date.now();
  const data: RoomData = {
    hostId: player.id,
    seats: [humanSeat(player, seatColors(capacity)[0], now)],
    game: null,
    reactions: [],
    nextReactionId: 1,
    actionAt: now,
    lobbyAt: now,
    recorded: false,
  };
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newCode();
    const inserted = await tx
      .insert(rooms)
      .values({ code, mode, capacity, isPublic, data })
      .onConflictDoNothing()
      .returning({ code: rooms.code });
    if (inserted.length) return code;
  }
  throw new ApiError("Could not create a room, try again", 503);
}

export async function createRoom(player: Identity, mode: Mode, capacity: number) {
  // Tidy up stale rooms as we go.
  await db.delete(rooms).where(lt(rooms.updatedAt, new Date(Date.now() - 24 * 60 * 60 * 1000)));
  return db.transaction((tx) => insertRoom(tx, player, mode, capacity, false));
}

export async function quickMatch(player: Identity, mode: Mode, capacity: number) {
  return db.transaction(async (tx) => {
    // Serialise matchmaking per queue so two players don't each open a room.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`match:${mode}:${capacity}`}))`);
    const open = await tx
      .select()
      .from(rooms)
      .where(
        and(
          eq(rooms.isPublic, true),
          eq(rooms.status, "lobby"),
          eq(rooms.mode, mode),
          eq(rooms.capacity, capacity),
          gt(rooms.updatedAt, new Date(Date.now() - 20_000)),
        ),
      )
      .orderBy(asc(rooms.createdAt))
      .limit(5)
      .for("update");

    for (const room of open) {
      const already = room.data.seats.some((s) => s.playerId === player.id);
      if (!already && room.data.seats.length >= room.capacity) continue;
      if (!already) {
        addPlayer(room, player, Date.now());
        await save(tx, room);
      }
      return room.code;
    }
    return insertRoom(tx, player, mode, capacity, true);
  });
}
