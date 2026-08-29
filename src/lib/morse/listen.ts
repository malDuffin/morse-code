import { TONE_HZ, getAudioContext, isTonePlaying, resumeAudio } from "./audio";
import { PACE_PRESETS } from "./pace";

const FFT = 2048;

function goertzelPower(buf: Float32Array, sampleRate: number, freq: number) {
  const n = buf.length;
  const k = Math.round((n * freq) / sampleRate);
  const w = (2 * Math.PI * k) / n;
  const cosine = Math.cos(w);
  const coeff = 2 * cosine;
  let q0 = 0;
  let q1 = 0;
  let q2 = 0;
  for (let i = 0; i < n; i++) {
    q0 = coeff * q1 - q2 + buf[i]!;
    q2 = q1;
    q1 = q0;
  }
  const real = q1 - q2 * cosine;
  const imag = q2 * Math.sin(w);
  return (real * real + imag * imag) / (n * n);
}

export type AirCopyHandlers = {
  onSymbol: (sym: "." | "-") => void;
  onCommit: () => void;
  onLevel: (n: number) => void;
  onTone: (on: boolean) => void;
  shouldIgnore: () => boolean;
  letterGapMs: () => number;
  ditMaxMs: () => number;
};

export async function startAirCopy(handlers: AirCopyHandlers): Promise<() => void> {
  await resumeAudio();
  const ctx = getAudioContext();
  if (!ctx) throw new Error("No audio");

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: false,
      autoGainControl: true,
    },
  });

  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = FFT;
  analyser.smoothingTimeConstant = 0;
  source.connect(analyser);
  const buf = new Float32Array(analyser.fftSize);

  let live = true;
  let tone = false;
  let started = 0;
  let lastOff = 0;
  let pending = false;
  let floor = 0.00002;
  let raf = 0;

  const tick = () => {
    if (!live) return;
    analyser.getFloatTimeDomainData(buf);
    const mag = goertzelPower(buf, ctx.sampleRate, TONE_HZ);
    const ctrl = goertzelPower(buf, ctx.sampleRate, 430);
    const ratio = mag / Math.max(ctrl, 1e-12);
    const level = Math.min(1, Math.sqrt(mag) * 48);
    handlers.onLevel(level);

    const ignore = handlers.shouldIgnore() || isTonePlaying();
    const now = performance.now();

    if (ignore) {
      if (tone) {
        tone = false;
        handlers.onTone(false);
      }
      raf = requestAnimationFrame(tick);
      return;
    }

    if (!tone) floor = floor * 0.97 + mag * 0.03;
    const onThresh = Math.max(0.00008, floor * 10);
    const offThresh = Math.max(0.00004, floor * 3);
    const heard = tone ? mag > offThresh && ratio > 2.2 : mag > onThresh && ratio > 3.2;
    const ditMax = handlers.ditMaxMs() || PACE_PRESETS.amateur.ditMaxMs;
    const letterGap = handlers.letterGapMs() || PACE_PRESETS.amateur.letterGapMs;

    if (!tone && heard) {
      tone = true;
      started = now;
      handlers.onTone(true);
    } else if (tone && !heard) {
      tone = false;
      const held = now - started;
      lastOff = now;
      pending = true;
      handlers.onTone(false);
      handlers.onSymbol(held < ditMax ? "." : "-");
    } else if (!tone && pending && lastOff && now - lastOff > letterGap) {
      pending = false;
      handlers.onCommit();
    }

    raf = requestAnimationFrame(tick);
  };

  raf = requestAnimationFrame(tick);

  return () => {
    live = false;
    cancelAnimationFrame(raf);
    try {
      source.disconnect();
    } catch {
      /* already down */
    }
    for (const track of stream.getTracks()) track.stop();
  };
}
