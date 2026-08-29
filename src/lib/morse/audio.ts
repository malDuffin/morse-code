import { CODES } from "./data";
import { playTimingOf, type Pace, type PlayTiming } from "./pace";

export const TONE_HZ = 612;
/** High ping, well away from the Morse tone so air-copy will not hear a dit. */
export const READY_HZ = 1860;
/** Latch ping over the still-running Morse tone — not 612 Hz. */
export const DASH_LATCH_HZ = 980;

let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
let osc: OscillatorNode | null = null;
let playing = false;

function ensure() {
  if (ctx) return;
  if (typeof window === "undefined") return;
  const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(ctx.destination);
}

export function getAudioContext() {
  ensure();
  return ctx;
}

export function isTonePlaying() {
  return playing;
}

export async function resumeAudio() {
  ensure();
  if (ctx && ctx.state === "suspended") await ctx.resume();
}

export function toneOn(freq = TONE_HZ) {
  ensure();
  if (!ctx || !gain) return;
  if (ctx.state === "suspended") void ctx.resume();
  if (playing) return;
  osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = freq;
  osc.connect(gain);
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.08, now + 0.012);
  osc.start();
  playing = true;
}

export function toneOff() {
  if (!ctx || !gain || !playing) return;
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + 0.02);
  try {
    osc?.stop(now + 0.03);
  } catch {
    /* already stopped */
  }
  playing = false;
  osc = null;
}

export async function blip(sym: "." | "-", muted = false) {
  if (muted) return;
  await resumeAudio();
  toneOn();
  await wait(sym === "-" ? 180 : 70);
  toneOff();
}

/** Short high ping: the letter is in, the paddle is free for the next one. */
export function readyTick(muted = false) {
  if (muted) return;
  ensure();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
  const ping = ctx.createOscillator();
  const g = ctx.createGain();
  ping.type = "triangle";
  ping.frequency.value = READY_HZ;
  g.gain.value = 0;
  ping.connect(g);
  g.connect(ctx.destination);
  const now = ctx.currentTime;
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(0.05, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
  ping.start(now);
  ping.stop(now + 0.075);
  ping.onended = () => {
    try {
      ping.disconnect();
      g.disconnect();
    } catch {
      /* already down */
    }
  };
}

/** Short mid ping: the hold is a dash — you can let go. Morse tone stays on. */
export function dashLatchTick(muted = false) {
  if (muted) return;
  ensure();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
  const ping = ctx.createOscillator();
  const g = ctx.createGain();
  ping.type = "triangle";
  ping.frequency.value = DASH_LATCH_HZ;
  g.gain.value = 0;
  ping.connect(g);
  g.connect(ctx.destination);
  const now = ctx.currentTime;
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(0.07, now + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
  ping.frequency.setValueAtTime(DASH_LATCH_HZ, now);
  ping.frequency.linearRampToValueAtTime(720, now + 0.05);
  ping.start(now);
  ping.stop(now + 0.06);
  ping.onended = () => {
    try {
      ping.disconnect();
      g.disconnect();
    } catch {
      /* already down */
    }
  };
}

export function unitMs(wpm = 18) {
  return 1200 / wpm;
}

function wait(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

function timingFrom(
  wpm: number,
  pace?: Pace,
): PlayTiming {
  if (pace) return playTimingOf(pace);
  const u = unitMs(wpm);
  return { ditMs: u, dahMs: u * 3, intraMs: u, letterMs: u * 3, wordMs: u * 7 };
}

export async function playCode(
  code: string,
  { wpm = 18, muted = false, pace }: { wpm?: number; muted?: boolean; pace?: Pace } = {},
) {
  ensure();
  if (ctx?.state === "suspended") await ctx.resume();
  const t = timingFrom(wpm, pace);
  for (const sym of code) {
    if (!muted) toneOn();
    await wait(sym === "-" ? t.dahMs : t.ditMs);
    toneOff();
    await wait(t.intraMs);
  }
}

export async function playLetterSequence(
  letters: string,
  {
    wpm = 18,
    muted = false,
    pace,
    onLetter,
    cancelled,
  }: {
    wpm?: number;
    muted?: boolean;
    pace?: Pace;
    onLetter?: (ch: string) => void;
    cancelled?: () => boolean;
  } = {},
) {
  const t = timingFrom(wpm, pace);
  for (const ch of letters) {
    if (cancelled?.()) return;
    if (ch === " ") {
      await wait(t.wordMs);
      continue;
    }
    onLetter?.(ch);
    const code = CODES[ch];
    if (!code) continue;
    await playCode(code, { wpm, muted, pace });
    await wait(t.letterMs);
  }
}
