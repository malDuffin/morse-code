import { resumeAudio, toneOff, toneOn } from "@/lib/morse/audio";
import { playTimingOf, timingOf } from "@/lib/morse/pace";
import { useMorse } from "@/store/morse";

let started = 0;
let paddleGen = 0;
let commitTimer = 0;
let dashTimer = 0;
let minDitTimer = 0;

export function isPaddleHeld() {
  return started !== 0;
}

function minDitMs() {
  return Math.max(70, playTimingOf(useMorse.getState().pace).ditMs);
}

export async function startPaddle() {
  if (started) return;
  const st = useMorse.getState();
  if (st.transmitting || st.status === "listen") return;
  if (st.status === "watch" && st.ghostPhase !== "copy") return;
  window.clearTimeout(minDitTimer);
  started = performance.now();
  const gen = ++paddleGen;
  window.clearTimeout(commitTimer);
  window.clearTimeout(dashTimer);
  const hold = timingOf(st.pace).ditMaxMs;
  dashTimer = window.setTimeout(() => useMorse.getState().latchDash(1), hold);
  st.press(1);
  await resumeAudio();
  if (paddleGen !== gen || !started) return;
  if (!useMorse.getState().muted) toneOn();
}

export function stopPaddle() {
  if (!started) return;
  const heldMs = performance.now() - started;
  const gen = paddleGen;
  started = 0;
  window.clearTimeout(dashTimer);
  window.clearTimeout(minDitTimer);
  const remain = Math.max(0, minDitMs() - heldMs);
  const muted = useMorse.getState().muted;

  const finish = () => {
    if (paddleGen !== gen) return;
    toneOff();
  };

  if (!muted && remain > 0) {
    void resumeAudio().then(() => {
      if (paddleGen !== gen || started) return;
      toneOn();
      minDitTimer = window.setTimeout(finish, remain);
    });
  } else {
    finish();
  }

  useMorse.getState().release(heldMs, 1);
  window.clearTimeout(commitTimer);
  const gap = timingOf(useMorse.getState().pace).letterGapMs;
  commitTimer = window.setTimeout(() => useMorse.getState().commit(1), gap);
}

export function abortPaddle() {
  paddleGen += 1;
  started = 0;
  window.clearTimeout(dashTimer);
  window.clearTimeout(minDitTimer);
  toneOff();
  useMorse.getState().abortHold();
}

export function ignoreKeyTarget(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return Boolean(
    el.closest("button, a, input, textarea, select, [data-overlay], [data-no-key], [data-node]"),
  );
}

/** Non-passive touch listeners so iOS never shows the text-selection loupe on the paddle. */
export function bindHoldSurface(
  el: HTMLElement,
  handlers: { onStart: () => void; onEnd: () => void },
) {
  const start = (e: TouchEvent) => {
    if (e.touches.length > 1) return;
    e.preventDefault();
    e.stopPropagation();
    handlers.onStart();
  };
  const end = (e: TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handlers.onEnd();
  };
  const block = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };
  el.addEventListener("touchstart", start, { passive: false });
  el.addEventListener("touchend", end, { passive: false });
  el.addEventListener("touchcancel", end, { passive: false });
  el.addEventListener("contextmenu", block);
  el.addEventListener("selectstart", block);
  return () => {
    el.removeEventListener("touchstart", start);
    el.removeEventListener("touchend", end);
    el.removeEventListener("touchcancel", end);
    el.removeEventListener("contextmenu", block);
    el.removeEventListener("selectstart", block);
  };
}
