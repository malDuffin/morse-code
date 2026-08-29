import type { BadgeId } from "./content";
import { DEFAULT_PACE, isPace, type Pace } from "./pace";

const KEY = "morse-code-v1";
const LEGACY_KEY = "morse-glass-v1";

export type Saved = {
  version: 1;
  bestStreak: number;
  score: number;
  kochUnlocked: number;
  badges: BadgeId[];
  silentMs: number;
  lettersUsed: string;
  pace: Pace;
  originBottom: boolean;
  mirrorX: boolean;
  daily: { date: string; complete: boolean; timeMs: number; misses: number } | null;
};

const empty = (): Saved => ({
  version: 1,
  bestStreak: 0,
  score: 0,
  kochUnlocked: 2,
  badges: [],
  silentMs: 0,
  lettersUsed: "",
  pace: DEFAULT_PACE,
  originBottom: false,
  mirrorX: false,
  daily: null,
});

export function loadSaved(): Saved {
  if (typeof window === "undefined") return empty();
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as Partial<Saved>;
    return {
      ...empty(),
      ...parsed,
      version: 1,
      pace: isPace(parsed.pace) ? parsed.pace : DEFAULT_PACE,
      originBottom: Boolean(parsed.originBottom),
      mirrorX: Boolean(parsed.mirrorX),
    };
  } catch {
    return empty();
  }
}

export function writeSaved(partial: Partial<Saved>) {
  if (typeof window === "undefined") return;
  const next = { ...loadSaved(), ...partial, version: 1 as const };
  localStorage.setItem(KEY, JSON.stringify(next));
  localStorage.removeItem(LEGACY_KEY);
}
