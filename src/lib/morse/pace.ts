export const PACE_IDS = ["beginner", "amateur", "intermediate", "expert"] as const;

export type Pace = (typeof PACE_IDS)[number];

export type PacePreset = {
  id: Pace;
  label: string;
  blurb: string;
  pauseLabel: string;
  dashLabel: string;
  letterGapMs: number;
  ditMaxMs: number;
  wordGapMs: number;
};

export const PACE_PRESETS: Record<Pace, PacePreset> = {
  beginner: {
    id: "beginner",
    label: "Beginner",
    blurb: "Long pause between letters",
    pauseLabel: "1.4s",
    dashLabel: "360ms",
    letterGapMs: 1400,
    ditMaxMs: 360,
    wordGapMs: 2200,
  },
  amateur: {
    id: "amateur",
    label: "Amateur",
    blurb: "Slow, steady sending",
    pauseLabel: "0.8s",
    dashLabel: "250ms",
    letterGapMs: 800,
    ditMaxMs: 250,
    wordGapMs: 1400,
  },
  intermediate: {
    id: "intermediate",
    label: "Intermediate",
    blurb: "Comfortable working pace",
    pauseLabel: "0.45s",
    dashLabel: "180ms",
    letterGapMs: 450,
    ditMaxMs: 180,
    wordGapMs: 800,
  },
  expert: {
    id: "expert",
    label: "Expert",
    blurb: "Tight contest spacing",
    pauseLabel: "0.22s",
    dashLabel: "120ms",
    letterGapMs: 220,
    ditMaxMs: 120,
    wordGapMs: 420,
  },
};

export const DEFAULT_PACE: Pace = "amateur";

export function isPace(value: unknown): value is Pace {
  return value === "beginner" || value === "amateur" || value === "intermediate" || value === "expert";
}

export function timingOf(pace: Pace): PacePreset {
  return PACE_PRESETS[pace] ?? PACE_PRESETS.amateur;
}

/** Playback units that match how this pace keys: dash length = latch time, dit = ⅓. */
export type PlayTiming = {
  ditMs: number;
  dahMs: number;
  intraMs: number;
  letterMs: number;
  wordMs: number;
};

export function playTimingOf(pace: Pace): PlayTiming {
  const t = timingOf(pace);
  const dahMs = t.ditMaxMs;
  const ditMs = Math.max(40, Math.round(dahMs / 3));
  return {
    ditMs,
    dahMs,
    intraMs: ditMs,
    letterMs: t.letterGapMs,
    wordMs: t.wordGapMs,
  };
}
