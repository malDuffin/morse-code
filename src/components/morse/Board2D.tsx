import { useLayoutEffect, useRef } from "react";
import { KOCH_LETTERS, NODES, TRACES, nextBranches, nextNeeded, reachableFrom, uvOf, type MorseNode, type Shape } from "@/lib/morse/data";
import { GLOW, GOLD, LED_OFF, MISS, PCB, TRACK, TRACK_HOT, TRACK_LED, CONFIRM, CONFIRM_GLOW } from "@/lib/morse/theme";
import { gsap, reducedMotion, useSvgMotion, type NodeMotion } from "@/lib/morse/motion";
import { useMorse } from "@/store/morse";
import { playCode, resumeAudio } from "@/lib/morse/audio";

const VB_W = 405;
const VB_H = 545;
const ALIGN = 0.8;
const DIM = 0.25;

function xy(id: string) {
  const node = NODES[id]!;
  const [u, v] = uvOf(node.pos);
  let x = u * VB_W;
  let y = v * VB_H;
  const { mirrorX, originBottom } = useMorse.getState();
  if (mirrorX) x = VB_W - x;
  if (originBottom) y = VB_H - y;
  return { x, y };
}

function tracePath(a: string, b: string) {
  const pa = xy(a);
  const pb = xy(b);
  if (a === "ROOT" || b === "ROOT") {
    const other = a === "ROOT" ? pb : pa;
    const root = xy("ROOT");
    return `M ${root.x} ${root.y} V ${other.y} H ${other.x}`;
  }
  if ((a === "S" && b === "V") || (a === "V" && b === "S")) {
    const s = xy("S");
    const v = xy("V");
    const midY = (s.y + v.y) / 2;
    return `M ${s.x} ${s.y} V ${midY} H ${v.x} V ${v.y}`;
  }
  if (Math.abs(pa.x - pb.x) < ALIGN) return `M ${pa.x} ${pa.y} V ${pb.y}`;
  if (Math.abs(pa.y - pb.y) < ALIGN) return `M ${pa.x} ${pa.y} H ${pb.x}`;
  return `M ${pa.x} ${pa.y} V ${pb.y} H ${pb.x}`;
}

export function Board2D() {
  const trail = useMorse((s) => s.trail);
  const current = useMorse((s) => s.current);
  const flash = useMorse((s) => s.flash);
  const keyDown = useMorse((s) => s.keyDown);
  const dashLatched = useMorse((s) => s.dashLatched);
  const airTone = useMorse((s) => s.airTone);
  const labels = useMorse((s) => s.labels);
  const hints = useMorse((s) => s.hints);
  const target = useMorse((s) => s.target);
  const targetKind = useMorse((s) => s.targetKind);
  const typed = useMorse((s) => s.typed);
  const mode = useMorse((s) => s.mode);
  const kochUnlocked = useMorse((s) => s.kochUnlocked);
  const selectNode = useMorse((s) => s.selectNode);
  const status = useMorse((s) => s.status);
  const confirmedLetter = useMorse((s) => s.confirmedLetter);
  const confirmPulse = useMorse((s) => s.confirmPulse);
  const originBottom = useMorse((s) => s.originBottom);
  const mirrorX = useMorse((s) => s.mirrorX);

  const active = new Set(trail);
  const unlocked = new Set(KOCH_LETTERS.slice(0, kochUnlocked));
  const tracking = status === "keying";
  const live = new Set(trail);
  if (tracking) {
    for (const id of reachableFrom(current)) live.add(id);
  }
  const next = tracking ? nextBranches(current) : { dot: null, dash: null };
  const nextSet = new Set([next.dot, next.dash].filter((id): id is string => Boolean(id)));
  const dimming = tracking && current !== "ROOT";
  const focusLetter =
    targetKind === "letter"
      ? target
      : target
        ? nextNeeded(target, typed).letter || null
        : null;
  const showFocus =
    Boolean(focusLetter) &&
    (mode === "challenge" ||
      mode === "transmit" ||
      mode === "famous" ||
      ((mode === "drill" || mode === "koch" || mode === "duel") && hints));

  const traces = TRACES.map(([a, b]) => {
    const onTrail = active.has(a) && active.has(b);
    const nextEdge =
      (a === current && nextSet.has(b)) || (b === current && nextSet.has(a));
    const reachable = live.has(a) && live.has(b);
    let kind: "trail" | "next" | "live" | "dim" = "live";
    if (dimming && !reachable) kind = "dim";
    else if (tracking && onTrail) kind = "trail";
    else if (tracking && nextEdge) kind = "next";
    return { a, b, kind };
  });

  return (
    <svg
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      className="board-plate pointer-events-none font-sans max-h-full max-w-full select-none"
      preserveAspectRatio="xMidYMid meet"
      data-origin={originBottom ? "bottom" : "top"}
      data-mirror={mirrorX ? "1" : "0"}
      role="img"
      aria-label="Morse code tree. Circles mean the last step was a dot. Rectangles mean the last step was a dash."
    >
      <defs>
        <filter id="led-glow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="2.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="target-glow" x="-120%" y="-120%" width="340%" height="340%">
          <feGaussianBlur stdDeviation="3.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect x="6" y="6" width="393" height="533" rx="22" fill={GOLD} />
      <rect x="13" y="13" width="379" height="519" rx="17" fill={PCB} />

      <text
        x="96"
        y="44"
        fill={GOLD}
        fontSize="15"
        letterSpacing="5"
        textAnchor="middle"
        fontWeight="500"
      >
        MORSE
      </text>
      <text
        x="309"
        y="44"
        fill={GOLD}
        fontSize="15"
        letterSpacing="5"
        textAnchor="middle"
        fontWeight="500"
      >
        CODE
      </text>

      {TRACES.map(([a, b]) => (
        <path
          key={`wire-${a}-${b}`}
          d={tracePath(a, b)}
          fill="none"
          stroke={GOLD}
          strokeWidth={1.7}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={DIM}
        />
      ))}

      {traces
        .filter((t) => t.kind !== "dim")
        .map(({ a, b, kind }) => {
          const trail = kind === "trail";
          const next = kind === "next";
          return (
            <path
              key={`${a}-${b}`}
              data-trace={`${a}-${b}`}
              data-kind={kind}
              d={tracePath(a, b)}
              fill="none"
              stroke={trail ? TRACK_HOT : GOLD}
              strokeWidth={next ? 3.6 : trail ? 2.8 : 1.7}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={trail || next ? 1 : 0.88}
            />
          );
        })}

      <Antenna
        active={active.has("ROOT") || keyDown || airTone}
        tracking={tracking}
        originBottom={originBottom}
      />

      {Object.values(NODES).map((node) => {
        if (node.id === "ROOT") return null;
        const onTrail = active.has(node.id);
        const selected = current === node.id;
        const isTarget = Boolean(showFocus && focusLetter === node.id);
        const locked =
          mode === "koch" && node.letter && !unlocked.has(node.letter as (typeof KOCH_LETTERS)[number]);
        const faded = dimming && !live.has(node.id);
        const nextHint = nextSet.has(node.id);
        const confirmed = confirmedLetter === node.id;
        const showTarget = isTarget && !selected && !confirmed;
        return (
          <Letter
            key={node.id}
            node={node}
            onTrail={onTrail}
            selected={selected}
            isTarget={showTarget}
            flash={selected ? flash : null}
            locked={Boolean(locked)}
            tracking={tracking}
            confirmed={confirmed}
            confirmPulse={confirmPulse}
            dashLatched={dashLatched && selected}
            faded={faded}
            nextHint={nextHint}
            onPick={() => {
              selectNode(node.id);
              const code = node.code;
              if (code && !useMorse.getState().muted) {
                void resumeAudio().then(() => playCode(code, { muted: useMorse.getState().muted }));
              }
            }}
          />
        );
      })}

      <Speaker glow={keyDown || airTone} originBottom={originBottom} />

      {labels &&
        Object.values(NODES).map((node) => {
          if (!node.letter) return null;
          const locked =
            mode === "koch" && !unlocked.has(node.letter as (typeof KOCH_LETTERS)[number]);
          if (locked) return null;
          const isTarget = Boolean(showFocus && focusLetter === node.id);
          return (
            <NodeLabel
              key={`lbl-${node.id}`}
              node={node}
              hot={current === node.id || active.has(node.id) || nextSet.has(node.id) || isTarget}
              here={tracking && current === node.id}
              confirmed={confirmedLetter === node.id}
              confirmPulse={confirmPulse}
              dashLatched={dashLatched && current === node.id}
              faded={dimming && !live.has(node.id)}
              nextHint={nextSet.has(node.id)}
              isTarget={Boolean(isTarget) && current !== node.id && confirmedLetter !== node.id}
            />
          );
        })}
    </svg>
  );
}

function Antenna({
  active,
  tracking,
  originBottom,
}: {
  active: boolean;
  tracking: boolean;
  originBottom: boolean;
}) {
  const { x, y } = xy("ROOT");
  const stroke = tracking && active ? TRACK_HOT : active ? GLOW : GOLD;
  const led = tracking && active ? TRACK_LED : active ? GLOW : LED_OFF;
  return (
    <g transform={`translate(${x} ${y}) rotate(${originBottom ? 180 : 0})`}>
      <polygon
        points="0,-13 7.5,5 -7.5,5"
        fill={PCB}
        stroke={stroke}
        strokeWidth="2.2"
        filter={active ? "url(#led-glow)" : undefined}
      />
      <circle
        cy={-2}
        r="3.2"
        fill={led}
        filter={active ? "url(#led-glow)" : undefined}
      />
    </g>
  );
}

function Speaker({ glow, originBottom }: { glow: boolean; originBottom: boolean }) {
  const stroke = glow ? GLOW : GOLD;
  const y = originBottom ? 56 : 516;
  return (
    <g transform={`translate(202.5 ${y})`} filter={glow ? "url(#led-glow)" : undefined}>
      <circle r="11" fill="none" stroke={stroke} strokeWidth="1.6" />
      <circle r="7" fill="none" stroke={stroke} strokeWidth="1.3" />
      <circle r="3.2" fill={glow ? GLOW : GOLD} />
    </g>
  );
}

function motionState(opts: {
  faded: boolean;
  confirmed: boolean;
  flash: "correct" | "miss" | null;
  isTarget: boolean;
  selected: boolean;
  tracking: boolean;
}): NodeMotion {
  if (opts.faded) return "dim";
  if (opts.flash === "miss") return "miss";
  if (opts.confirmed) return "confirm";
  if (opts.isTarget && !opts.selected) return "target";
  if (opts.selected && opts.tracking) return "here";
  return "idle";
}

function Letter({
  node,
  onTrail,
  selected,
  isTarget,
  flash,
  locked,
  tracking,
  confirmed,
  confirmPulse,
  dashLatched,
  faded,
  nextHint,
  onPick,
}: {
  node: MorseNode;
  onTrail: boolean;
  selected: boolean;
  isTarget: boolean;
  flash: "correct" | "miss" | null;
  locked: boolean;
  tracking: boolean;
  confirmed: boolean;
  confirmPulse: number;
  dashLatched: boolean;
  faded: boolean;
  nextHint: boolean;
  onPick: () => void;
}) {
  const { x, y } = xy(node.id);
  const motionRef = useRef<SVGGElement>(null);
  const state = motionState({ faded, confirmed, flash, isTarget, selected, tracking });
  useSvgMotion(motionRef, state, confirmed ? confirmPulse : 0);

  const stroke =
    flash === "miss"
      ? MISS
      : confirmed
        ? CONFIRM
        : isTarget && !selected
          ? GLOW
          : tracking && (selected || onTrail || nextHint)
            ? TRACK_HOT
            : selected || onTrail
              ? GLOW
              : GOLD;
  const led =
    flash === "miss"
      ? MISS
      : confirmed
        ? CONFIRM_GLOW
        : isTarget && !selected
          ? GLOW
          : tracking && selected
            ? TRACK_LED
            : tracking && (onTrail || nextHint)
              ? TRACK
              : selected
                ? GLOW
                : onTrail
                  ? GLOW
                  : LED_OFF;
  const [w, h, r] = sizeFor(node.shape);
  const opacity = locked && !isTarget ? 0.28 : 1;
  const markR = node.shape === "circle" ? r : Math.max(w, h) / 2;

  return (
    <g
      transform={`translate(${x} ${y})`}
      opacity={opacity}
      data-node={node.id}
      data-faded={faded ? "1" : "0"}
      data-target={isTarget && !selected ? "1" : "0"}
      data-filled={onTrail || selected || confirmed || dashLatched ? "1" : "0"}
      className="cursor-pointer"
      style={{ pointerEvents: "auto" }}
      onClick={(e) => {
        e.stopPropagation();
        onPick();
      }}
    >
      <g ref={motionRef}>
        {isTarget && !selected && <TargetMark r={markR} />}
        <NodeOutline
          shape={node.shape}
          w={w}
          h={h}
          r={r}
          stroke={stroke}
          on={onTrail || selected || confirmed}
          filled={onTrail || selected || confirmed || Boolean(dashLatched)}
        />
        {!(onTrail || selected || confirmed || dashLatched) && (
          <circle
            r={node.shape === "circle" ? r * 0.34 : Math.min(w, h) * 0.28}
            fill={led}
            filter={isTarget || nextHint ? "url(#led-glow)" : undefined}
          />
        )}
      </g>
    </g>
  );
}

function TargetMark({ r }: { r: number }) {
  const glow = useRef<SVGCircleElement>(null);
  const pingA = useRef<SVGCircleElement>(null);
  const pingB = useRef<SVGCircleElement>(null);
  const orbit = useRef<SVGCircleElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      if (reducedMotion()) {
        gsap.set(glow.current, { opacity: 0.28 });
        gsap.set([pingA.current, pingB.current], { opacity: 0.45 });
        return;
      }
      gsap.fromTo(
        glow.current,
        { opacity: 0.22 },
        { opacity: 0.55, duration: 0.7, yoyo: true, repeat: -1, ease: "sine.inOut" },
      );
      const ping = (el: SVGCircleElement | null, delay: number) => {
        if (!el) return;
        gsap.fromTo(
          el,
          { attr: { r: r + 4 }, opacity: 1 },
          { attr: { r: r * 3.1 + 10 }, opacity: 0, duration: 1.35, repeat: -1, delay, ease: "power1.out" },
        );
      };
      ping(pingA.current, 0);
      ping(pingB.current, 0.5);
      gsap.to(orbit.current, {
        rotation: 360,
        duration: 4.6,
        repeat: -1,
        ease: "none",
        svgOrigin: "0 0",
      });
    });
    return () => ctx.revert();
  }, [r]);

  return (
    <g pointerEvents="none" data-target-mark="1" filter="url(#target-glow)">
      <circle ref={glow} r={r + 14} fill={GOLD} opacity={0.3} />
      <circle ref={pingA} r={r + 4} fill="none" stroke={GOLD} strokeWidth="2.6" />
      <circle ref={pingB} r={r + 4} fill="none" stroke={GLOW} strokeWidth="1.8" />
      <circle
        ref={orbit}
        r={r + 13}
        fill="none"
        stroke={GOLD}
        strokeWidth="2"
        strokeDasharray="5 7"
        strokeLinecap="round"
      />
    </g>
  );
}

function NodeLabel({
  node,
  hot,
  here,
  confirmed,
  confirmPulse,
  dashLatched,
  faded,
  nextHint,
  isTarget,
}: {
  node: MorseNode;
  hot: boolean;
  here: boolean;
  confirmed: boolean;
  confirmPulse: number;
  dashLatched?: boolean;
  faded?: boolean;
  nextHint?: boolean;
  isTarget?: boolean;
}) {
  const { x, y } = xy(node.id);
  const [w, h, r] = sizeFor(node.shape);
  const [dx, dy] = labelPos(node.shape, w, h, r);
  const motionRef = useRef<SVGGElement>(null);
  const state = motionState({
    faded: Boolean(faded),
    confirmed,
    flash: null,
    isTarget: Boolean(isTarget),
    selected: here,
    tracking: here,
  });
  useSvgMotion(motionRef, state, confirmed ? confirmPulse : 0);
  const fill = confirmed
    ? CONFIRM
    : isTarget
      ? GLOW
      : dashLatched || here || nextHint
        ? TRACK_HOT
        : hot
          ? GLOW
          : GOLD;
  return (
    <g transform={`translate(${x + dx} ${y + dy})`}>
      <g ref={motionRef}>
        <text
          fill={fill}
          stroke={PCB}
          strokeWidth="4.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          paintOrder="stroke fill"
          fontSize={here || confirmed || isTarget ? 18 : 15}
          fontWeight="600"
          letterSpacing="0.04em"
          textAnchor="middle"
          dominantBaseline="middle"
          pointerEvents="none"
        >
          {node.letter}
        </text>
      </g>
    </g>
  );
}

function NodeOutline({
  shape,
  w,
  h,
  r,
  stroke,
  on,
  filled,
}: {
  shape: Shape;
  w: number;
  h: number;
  r: number;
  stroke: string;
  on: boolean;
  filled?: boolean;
}) {
  const sw = on || filled ? 2.4 : 1.8;
  const fill = filled ? stroke : PCB;
  if (shape === "circle") {
    return <circle r={r} fill={fill} stroke={stroke} strokeWidth={sw} />;
  }
  const rx = Math.min(w, h) / 2;
  return (
    <rect
      x={-w / 2}
      y={-h / 2}
      width={w}
      height={h}
      rx={rx}
      fill={fill}
      stroke={stroke}
      strokeWidth={sw}
    />
  );
}

function sizeFor(shape: Shape): [number, number, number] {
  if (shape === "circle") return [16, 16, 9];
  if (shape === "square") return [16, 16, 8];
  if (shape === "hrect") return [24, 9, 8];
  if (shape === "vrect") return [9, 24, 8];
  return [16, 16, 8];
}

function labelPos(shape: Shape, w: number, _h: number, r: number): [number, number] {
  if (shape === "hrect" || shape === "square" || shape === "vrect") return [w * 0.5 + 11, 1];
  return [0, r + 13];
}
