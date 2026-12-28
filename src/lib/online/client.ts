"use client";

import { AVATARS } from "./types";

export interface Profile {
  id: string;
  secret: string;
  name: string;
  avatar: string;
}

const KEY = "jugnu.me";
const NICKNAMES = ["Star", "Comet", "Mango", "Tiger", "Pixel", "Rocket", "Lotus", "Echo"];

export class RequestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, options: { body?: unknown; profile?: Profile | null } = {}): Promise<T> {
  const { body, profile } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (profile) {
    headers["x-player-id"] = profile.id;
    headers["x-player-secret"] = profile.secret;
  }
  const response = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new RequestError(data.error ?? "Something went wrong", response.status);
  return data as T;
}

export function loadProfile(): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as Profile | null;
    return p?.id && p.secret ? p : null;
  } catch {
    return null;
  }
}

function store(profile: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // private mode: the profile lasts for this visit only
  }
  return profile;
}

export async function saveProfile(name: string, avatar: string) {
  return store(await api<Profile>("/api/player", { body: { name, avatar }, profile: loadProfile() }));
}

let pending: Promise<Profile> | null = null;

/** Returns a verified guest profile, creating one on first use. */
export function ensureProfile(): Promise<Profile> {
  pending ??= (async () => {
    const existing = loadProfile();
    if (existing) {
      try {
        await api("/api/player", { profile: existing });
        return existing;
      } catch (error) {
        if (!(error instanceof RequestError) || error.status !== 401) throw error;
      }
    }
    const name = existing?.name ?? `${NICKNAMES[Math.floor(Math.random() * NICKNAMES.length)]}${Math.floor(Math.random() * 90 + 10)}`;
    const avatar = existing?.avatar ?? AVATARS[Math.floor(Math.random() * AVATARS.length)];
    return saveProfile(name, avatar);
  })().finally(() => {
    pending = null;
  });
  return pending;
}
