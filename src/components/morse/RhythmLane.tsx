import { useEffect, useRef, useState } from "react";
import { useMorse } from "@/store/morse";
import { cn } from "@/lib/utils";

export function RhythmLane() {
  const notes = useMorse((s) => s.rhythmNotes);
  const running = useMorse((s) => s.rhythmRunning);
  const [now, setNow] = useState(() => performance.now());
  const raf = useRef(0);

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      void dt;
      setNow(t);
      const st = useMorse.getState();
      for (const n of st.rhythmNotes) {
        if (!n.consumed && t > n.hitAt + 180) st.rhythmMissNote(n.id);
      }
      const live = useMorse.getState().rhythmNotes;
      if (live.length && live.every((n) => n.consumed) && st.mode === "rhythm") {
        // next round is scheduled by the store
      }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [running]);

  if (!running) return null;

  return (
    <div className="relative h-28 w-[min(280px,70vw)] overflow-hidden rounded-2xl border border-border">
      <div className="bg-gold/80 absolute right-3 left-3 h-0.5" style={{ top: "78%" }} />
      {notes.map((n) => {
        if (n.consumed) return null;
        const p = (now - n.spawn) / (n.hitAt - n.spawn);
        if (p < -0.1 || p > 1.2) return null;
        return (
          <span
            key={n.id}
            className={cn(
              "absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-gold text-gold font-mono text-sm",
              n.sym === "-" ? "h-5 w-10 rounded-md" : "size-7",
            )}
            style={{ top: `${p * 78}%` }}
          >
            {n.sym === "." ? "·" : "−"}
          </span>
        );
      })}
    </div>
  );
}
