import { boolean, index, integer, jsonb, pgTable, serial, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import type { Mode } from "@/lib/ludo/types";
import type { RoomData } from "@/lib/online/types";

export const players = pgTable(
  "players",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    secretHash: text("secret_hash").notNull(),
    name: varchar("name", { length: 24 }).notNull(),
    avatar: varchar("avatar", { length: 16 }).notNull(),
    trophies: integer("trophies").notNull().default(0),
    gamesPlayed: integer("games_played").notNull().default(0),
    wins: integer("wins").notNull().default(0),
    captures: integer("captures").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("players_trophies_idx").on(t.trophies)],
);

export const rooms = pgTable(
  "rooms",
  {
    code: varchar("code", { length: 6 }).primaryKey(),
    isPublic: boolean("is_public").notNull().default(false),
    mode: text("mode").$type<Mode>().notNull(),
    capacity: integer("capacity").notNull(),
    status: text("status").$type<"lobby" | "playing" | "finished">().notNull().default("lobby"),
    data: jsonb("data").$type<RoomData>().notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("rooms_matchmaking_idx").on(t.isPublic, t.status, t.updatedAt)],
);

export const matches = pgTable(
  "matches",
  {
    id: serial("id").primaryKey(),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    roomCode: varchar("room_code", { length: 6 }).notNull(),
    mode: text("mode").notNull(),
    place: integer("place").notNull(),
    playerCount: integer("player_count").notNull(),
    captures: integer("captures").notNull().default(0),
    trophies: integer("trophies").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("matches_player_idx").on(t.playerId, t.createdAt)],
);
