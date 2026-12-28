"use client";

import { useCallback, useSyncExternalStore } from "react";
import { setSoundEnabled } from "./sound";

export type ThemeId = "festive" | "midnight" | "wood";

export interface Settings {
  sound: boolean;
  theme: ThemeId;
  autoMove: boolean;
}

const KEY = "jugnu.settings";
const DEFAULTS: Settings = { sound: true, theme: "festive", autoMove: true };

let cache: Settings | null = null;
const listeners = new Set<() => void>();

function read(): Settings {
  if (cache) return cache;
  try {
    cache = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    cache = DEFAULTS;
  }
  setSoundEnabled(cache!.sound);
  return cache!;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSettings() {
  const settings = useSyncExternalStore(subscribe, read, () => DEFAULTS);
  const update = useCallback((patch: Partial<Settings>) => {
    cache = { ...read(), ...patch };
    setSoundEnabled(cache.sound);
    try {
      localStorage.setItem(KEY, JSON.stringify(cache));
    } catch {
      // storage unavailable (private mode) — keep in memory
    }
    listeners.forEach((l) => l());
  }, []);
  return [settings, update] as const;
}
