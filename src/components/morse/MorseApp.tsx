import { useEffect, useRef } from "react";
import { HUD } from "./HUD";
import { Board2D } from "./Board2D";
import { abortPaddle, ignoreKeyTarget, startPaddle, stopPaddle } from "./paddle";
import { useMorse } from "@/store/morse";
import { cn } from "@/lib/utils";
import { resumeAudio } from "@/lib/morse/audio";
import { gsap, reducedMotion } from "@/lib/morse/motion";

let introOnce = false;

function useEarIntro() {
  useEffect(() => {
    if (introOnce) return;
    introOnce = true;
    const steps: [string, string][] = [
      [".", "E"],
      [".-", "A"],
      [".-.", "R"],
    ];
    void (async () => {
      for (const [code, letter] of steps) {
        const now = useMorse.getState();
        if (now.mode !== "simple" || now.keyDown) return;
        now.playPath(code, letter);
        await new Promise((r) => setTimeout(r, 420));
      }
      const end = useMorse.getState();
      if (end.mode !== "simple") return;
      useMorse.setState({
        decoded: "EAR",
        lastLetter: "R",
        lastCode: ".-.",
        status: "idle",
        confirmedLetter: "R",
        confirmPulse: 1,
        message: "EAR  · − ·    Your turn — tap anywhere, or hold the key",
      });
    })();
  }, []);
}

type TiltMode = "idle" | "pending" | "key" | "tilt";

const REST_RX = 10;
const REST_RY = -6;

export function MorseApp() {
  const mode = useMorse((s) => s.mode);
  const confirmPulse = useMorse((s) => s.confirmPulse);
  const tilt = useRef({
    rx: REST_RX,
    ry: REST_RY,
    px: 0,
    py: 0,
    mode: "idle" as TiltMode,
    timer: 0,
    pointer: -1,
  });
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    useMorse.getState().hydrate();
  }, []);
  useEarIntro();

  useEffect(() => {
    const root = document.getElementById("morse-stage");
    if (!root) return;
    const apply = () => {
      const el = boardRef.current;
      if (!el) return;
      el.style.setProperty("--rx", `${tilt.current.rx}deg`);
      el.style.setProperty("--ry", `${tilt.current.ry}deg`);
    };
    apply();

    const clearTimer = () => {
      if (tilt.current.timer) {
        window.clearTimeout(tilt.current.timer);
        tilt.current.timer = 0;
      }
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (ignoreKeyTarget(e.target)) return;
      void resumeAudio();
      tilt.current.px = e.clientX;
      tilt.current.py = e.clientY;
      tilt.current.mode = "pending";
      tilt.current.pointer = e.pointerId;
      clearTimer();
      tilt.current.timer = window.setTimeout(() => {
        if (tilt.current.mode === "pending") {
          tilt.current.mode = "key";
          void startPaddle();
        }
      }, 90);
    };

    const onMove = (e: PointerEvent) => {
      const t = tilt.current;
      if (t.mode === "idle") return;
      if (t.pointer !== -1 && e.pointerId !== t.pointer) return;
      const dx = e.clientX - t.px;
      const dy = e.clientY - t.py;
      if ((t.mode === "pending" || t.mode === "key") && Math.hypot(dx, dy) > 9) {
        if (t.mode === "key" && useMorse.getState().dashLatched) return;
        t.mode = "tilt";
        clearTimer();
        abortPaddle();
      }
      if (t.mode !== "tilt") return;
      t.ry = Math.max(-38, Math.min(38, t.ry + dx * 0.22));
      t.rx = Math.max(-18, Math.min(28, t.rx - dy * 0.18));
      t.px = e.clientX;
      t.py = e.clientY;
      apply();
    };

    const onUp = (e: PointerEvent) => {
      const t = tilt.current;
      if (t.pointer !== -1 && e.pointerId !== t.pointer) return;
      clearTimer();
      if (t.mode === "pending") {
        t.mode = "key";
        void startPaddle().then(() => stopPaddle());
      } else if (t.mode === "key") {
        stopPaddle();
      }
      t.mode = "idle";
      t.pointer = -1;
    };

    const editable = (target: EventTarget | null) => {
      const el = target instanceof Element ? target : null;
      return Boolean(el?.closest("input, textarea, [contenteditable='true']"));
    };
    const blockSelect = (e: Event) => {
      if (editable(e.target)) return;
      e.preventDefault();
    };

    root.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("selectstart", blockSelect);
    window.addEventListener("dragstart", blockSelect);
    window.addEventListener("contextmenu", blockSelect);
    return () => {
      clearTimer();
      root.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("selectstart", blockSelect);
      window.removeEventListener("dragstart", blockSelect);
      window.removeEventListener("contextmenu", blockSelect);
    };
  }, []);

  useEffect(() => {
    if (!confirmPulse) return;
    if (reducedMotion()) return;
    const t = tilt.current;
    if (t.mode === "tilt") return;
    const el = boardRef.current;
    if (!el) return;

    let nextRx = t.rx;
    let nextRy = t.ry;
    for (let i = 0; i < 8; i++) {
      const theta = Math.random() * Math.PI * 2;
      const mag = 5 + Math.random() * 4.5;
      nextRx = REST_RX + Math.sin(theta) * mag * 0.55;
      nextRy = REST_RY + Math.cos(theta) * mag;
      if (Math.hypot(nextRx - t.rx, nextRy - t.ry) > 4) break;
    }

    const proxy = { rx: t.rx, ry: t.ry };
    const tween = gsap.to(proxy, {
      rx: nextRx,
      ry: nextRy,
      duration: 0.55,
      ease: "power2.out",
      overwrite: true,
      onUpdate: () => {
        t.rx = proxy.rx;
        t.ry = proxy.ry;
        el.style.setProperty("--rx", `${t.rx}deg`);
        el.style.setProperty("--ry", `${t.ry}deg`);
      },
    });
    return () => {
      tween.kill();
    };
  }, [confirmPulse]);

  return (
    <div
      id="morse-stage"
      className="bg-bg relative h-dvh w-full overflow-hidden text-fg"
      data-mode={mode}
      style={{ touchAction: "none" }}
    >
      <div className="aura pointer-events-none absolute inset-0" />
      <div
        className={cn(
          "board-stage pointer-events-none absolute inset-x-0 top-16 z-10 flex items-center justify-center px-3 sm:top-[4.5rem]",
          mode === "famous"
            ? "bottom-72 md:left-64 md:right-8 md:bottom-44 lg:inset-x-72"
            : "bottom-40 sm:bottom-44 lg:inset-x-72",
        )}
      >
        <div ref={boardRef} className="board-tilt" aria-label="Morse trainer card. Drag to tilt. Tap to key.">
          <div className="board-edge" />
          <Board2D />
          <div className="board-shine" />
        </div>
      </div>
      <HUD />
    </div>
  );
}
