import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import {
  Antenna,
  Award,
  EyeOff,
  Ghost,
  Grid2x2,
  Keyboard,
  Landmark,
  Menu,
  Mic,
  MicOff,
  Radio,
  SlidersHorizontal,
  Swords,
  Volume2,
  VolumeX,
  Waypoints,
  X,
  Zap,
} from "lucide-react";
import { CODES, LEARNER_SETS, nextBranches, nextNeeded, pretty, walk } from "@/lib/morse/data";
import { BADGE_DEFS, famousById, famousOrdinal, QSO_STORIES } from "@/lib/morse/content";
import { blip, playCode, playLetterSequence, readyTick, resumeAudio, toneOff, toneOn } from "@/lib/morse/audio";
import { startAirCopy } from "@/lib/morse/listen";
import { PACE_IDS, PACE_PRESETS, playTimingOf, timingOf, type Pace } from "@/lib/morse/pace";
import { overlayIn, useTargetPulse } from "@/lib/morse/motion";
import { useMorse, type Mode } from "@/store/morse";
import { cn } from "@/lib/utils";
import { RhythmLane } from "./RhythmLane";
import { bindHoldSurface, isPaddleHeld, startPaddle, stopPaddle } from "./paddle";

const CORE: { id: Mode; label: string }[] = [{ id: "simple", label: "Board" }];

const GAMES: { id: Mode; label: string; blurb: string; icon: typeof Radio }[] = [
  { id: "challenge", label: "Challenge", blurb: "Hit the target letter. Streaks score.", icon: Zap },
  { id: "drill", label: "Ear drill", blurb: "Hear it, then key it back.", icon: Radio },
  { id: "transmit", label: "Send", blurb: "Type a sentence. Key it one letter at a time.", icon: Keyboard },
  { id: "koch", label: "Koch campaign", blurb: "Unlock letters in order. The tree grows gold.", icon: Waypoints },
  { id: "blind", label: "Blind board", blurb: "Shapes stay. Names fade.", icon: EyeOff },
  { id: "rhythm", label: "Rhythm key", blurb: "Falling ·/− notes. Hit the line.", icon: Zap },
  { id: "ghost", label: "Ghost copy", blurb: "The card flashes a path. Reproduce it.", icon: Ghost },
  { id: "qso", label: "QSO stories", blurb: "Incoming traffic on a clock.", icon: Antenna },
  { id: "famous", label: "Famous codes", blurb: "Recreate ten historic Morse signals.", icon: Landmark },
  { id: "duel", label: "Duel", blurb: "Race a station — or a second paddle.", icon: Swords },
  { id: "cipher", label: "Daily cipher", blurb: "One hidden sentence per day.", icon: Grid2x2 },
];

const AIR = {
  label: "Air copy",
  blurb: "Mic on. Decode a nearby paddle.",
  icon: Mic,
};

function HowToCopy() {
  const originBottom = useMorse((s) => s.originBottom);
  const mirrorX = useMorse((s) => s.mirrorX);
  return (
    <p className="text-muted text-sm leading-snug">
      Start at the antenna. Circles are dots, capsules are dashes.
      {originBottom ? " Antenna sits at the bottom — the tree grows up." : ""}
      {mirrorX ? " Left and right are swapped." : ""}
      {" "}Drag the card to tilt it. Tap the board or empty space to key.
    </p>
  );
}

export function HUD() {
  const mode = useMorse((s) => s.mode);
  const setMode = useMorse((s) => s.setMode);
  const message = useMorse((s) => s.message);
  const decoded = useMorse((s) => s.decoded);
  const target = useMorse((s) => s.target);
  const targetKind = useMorse((s) => s.targetKind);
  const typed = useMorse((s) => s.typed);
  const score = useMorse((s) => s.score);
  const streak = useMorse((s) => s.streak);
  const bestStreak = useMorse((s) => s.bestStreak);
  const combo = useMorse((s) => s.combo);
  const muted = useMorse((s) => s.muted);
  const hints = useMorse((s) => s.hints);
  const labels = useMorse((s) => s.labels);
  const setName = useMorse((s) => s.setName);
  const flash = useMorse((s) => s.flash);
  const status = useMorse((s) => s.status);
  const transmitting = useMorse((s) => s.transmitting);
  const gamesOpen = useMorse((s) => s.gamesOpen);
  const badgesOpen = useMorse((s) => s.badgesOpen);
  const menuOpen = useMorse((s) => s.menuOpen);
  const settingsOpen = useMorse((s) => s.settingsOpen);
  const pace = useMorse((s) => s.pace);
  const badgeToast = useMorse((s) => s.badgeToast);
  const badges = useMorse((s) => s.badges);
  const kochUnlocked = useMorse((s) => s.kochUnlocked);
  const kochHits = useMorse((s) => s.kochHits);
  const duelP1 = useMorse((s) => s.duelP1);
  const duelP2 = useMorse((s) => s.duelP2);
  const duelVs = useMorse((s) => s.duelVs);
  const cipherText = useMorse((s) => s.cipherText);
  const cipherDone = useMorse((s) => s.cipherDone);
  const cipherDate = useMorse((s) => s.cipherDate);
  const rhythmCombo = useMorse((s) => s.rhythmCombo);
  const qsoId = useMorse((s) => s.qsoId);
  const famousId = useMorse((s) => s.famousId);
  const ghostPhase = useMorse((s) => s.ghostPhase);
  const current = useMorse((s) => s.current);
  const path = useMorse((s) => s.path);
  const listening = useMorse((s) => s.listening);
  const listenLevel = useMorse((s) => s.listenLevel);
  const airTone = useMorse((s) => s.airTone);

  useDrillPlayer();
  useTransmitPlayer();
  useGhostPlayer();
  useDuelCpu();
  useSilentClock();
  useDismissOverlays();
  useAirCopy();


  const game = GAMES.find((g) => g.id === mode);

  return (
    <div className="pointer-events-none absolute inset-0 text-fg">
      <header className="pointer-events-none absolute top-[max(1rem,env(safe-area-inset-top))] right-4 left-4 z-20 flex items-center gap-2">
        <div className="glass pointer-events-auto flex items-center gap-2.5 rounded-2xl px-3 py-2" data-overlay>
          <span className="bg-gold size-2.5 rounded-full shadow-[0_0_12px_var(--color-gold)]" />
          <div className="leading-tight">
            <div className="text-2xs font-medium tracking-kicker">MORSE</div>
            <div className="text-muted text-2xs">Code</div>
          </div>
        </div>

        <nav className="glass pointer-events-auto hidden items-center gap-1 rounded-full p-1 sm:flex" data-overlay>
          <button
            className={cn("chip", mode === "simple" && "chip-on")}
            onClick={() => setMode("simple")}
          >
            Board
          </button>
          <button
            className={cn("chip", gamesOpen && "chip-on")}
            onClick={() => useMorse.getState().toggleGames()}
          >
            Games
          </button>
          <button
            className={cn("chip", badgesOpen && "chip-on")}
            onClick={() => useMorse.getState().toggleBadges()}
          >
            Badges
          </button>
          <button
            className={cn("chip", settingsOpen && "chip-on")}
            onClick={() => useMorse.getState().toggleSettings()}
          >
            Settings
          </button>
        </nav>

        <div className="pointer-events-auto ml-auto flex items-center gap-2" data-overlay>
          <div className="glass hidden gap-1 rounded-full p-1 sm:flex">
            <IconBtn
              active={!muted}
              label={muted ? "Muted" : "Tone"}
              onClick={() => useMorse.getState().toggleMute()}
            >
              {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </IconBtn>
            <IconBtn
              active={listening}
              label={listening ? "Stop air copy" : "Listen"}
              onClick={() => useMorse.getState().toggleListen()}
            >
              {listening ? <Mic className="size-4" /> : <MicOff className="size-4" />}
            </IconBtn>
            <IconBtn
              active={labels}
              label="Labels"
              onClick={() => useMorse.getState().toggleLabels()}
            >
              Aa
            </IconBtn>
            <IconBtn active={hints} label="Hints" onClick={() => useMorse.getState().toggleHints()}>
              ?
            </IconBtn>
          </div>
          <button
            className="glass grid size-11 place-items-center rounded-full sm:hidden"
            onClick={() => useMorse.getState().toggleMenu()}
            aria-label="Menu"
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <OverlayFrame
          variant="right"
          data-overlay
          className="glass pointer-events-auto absolute top-20 right-4 left-4 z-30 rounded-2xl p-3 sm:hidden"
        >
          <div className="mb-2 flex gap-1">
            {CORE.map((m) => (
              <button
                key={m.id}
                className={cn("chip", mode === m.id && "chip-on")}
                onClick={() => setMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1">
            {GAMES.map((g) => (
              <button
                key={g.id}
                className={cn("chip justify-start", mode === g.id && "chip-on")}
                onClick={() => setMode(g.id)}
              >
                {g.label}
              </button>
            ))}
            <button
              type="button"
              className={cn("chip justify-start", listening && "chip-on")}
              onClick={() => useMorse.getState().toggleListen()}
            >
              Air copy
            </button>
          </div>
          <div className="mt-2 flex gap-1">
            <IconBtn active={!muted} label="Tone" onClick={() => useMorse.getState().toggleMute()}>
              {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </IconBtn>
            <IconBtn
              active={listening}
              label="Listen"
              onClick={() => useMorse.getState().toggleListen()}
            >
              {listening ? <Mic className="size-4" /> : <MicOff className="size-4" />}
            </IconBtn>
            <IconBtn active={labels} label="Labels" onClick={() => useMorse.getState().toggleLabels()}>
              Aa
            </IconBtn>
            <IconBtn
              active={settingsOpen}
              label="Settings"
              onClick={() => useMorse.getState().toggleSettings()}
            >
              <SlidersHorizontal className="size-4" />
            </IconBtn>
            <button className="chip" onClick={() => useMorse.getState().toggleBadges()}>
              Badges
            </button>
          </div>
        </OverlayFrame>
      )}

      {gamesOpen && (
        <OverlayFrame
          variant="center"
          data-overlay
          className="glass pointer-events-auto absolute top-20 left-1/2 z-30 hidden w-[min(520px,calc(100%-2rem))] rounded-3xl p-4 sm:block"
        >
          <p className="text-muted mb-3 text-kicker tracking-kicker uppercase">Games</p>
          <div className="grid grid-cols-2 gap-2">
            {GAMES.map((g) => {
              const Icon = g.icon;
              return (
                <button
                  key={g.id}
                  type="button"
                  data-game={g.id}
                  className={cn(
                    "rounded-2xl border border-border px-3 py-3 text-left transition-colors duration-(--motion-quick)",
                    mode === g.id ? "bg-accent text-accent-fg" : "hover:bg-elevated",
                  )}
                  onClick={() => setMode(g.id)}
                >
                  <div className="mb-1 flex items-center gap-2 text-sm font-medium">
                    <Icon className="size-4" />
                    {g.label}
                  </div>
                  <p className={cn("text-xs leading-snug", mode === g.id ? "text-accent-fg/70" : "text-muted")}>
                    {g.blurb}
                  </p>
                </button>
              );
            })}
            <button
              type="button"
              data-game="air"
              className={cn(
                "rounded-2xl border border-border px-3 py-3 text-left transition-colors duration-(--motion-quick)",
                listening ? "bg-accent text-accent-fg" : "hover:bg-elevated",
              )}
              onClick={() => useMorse.getState().toggleListen()}
            >
              <div className="mb-1 flex items-center gap-2 text-sm font-medium">
                <Mic className="size-4" />
                {AIR.label}
              </div>
              <p className={cn("text-xs leading-snug", listening ? "text-accent-fg/70" : "text-muted")}>
                {AIR.blurb}
              </p>
            </button>
          </div>
        </OverlayFrame>
      )}

      {badgesOpen && <BadgePanel badges={badges} />}
      {settingsOpen && <SettingsPanel pace={pace} />}

      <LastSend />

      <aside
        className={cn(
          "pointer-events-auto absolute top-24 left-4 hidden w-[min(260px,28vw)] flex-col gap-3",
          mode === "famous" ? "md:flex" : "lg:flex",
        )}
      >
        <div className={cn("glass rounded-3xl p-4", flash === "correct" && "ring-ok/60 ring-1", flash === "miss" && "ring-miss/60 ring-1", mode === "famous" && "max-h-[min(70dvh,36rem)] overflow-y-auto")}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="kicker mb-0">
              {mode === "simple"
                ? listening
                  ? "Air copy"
                  : "Decoded"
                : mode === "transmit"
                  ? "Send"
                  : mode === "cipher"
                    ? "Cipher"
                    : mode === "famous"
                      ? "Famous"
                      : "Target"}
            </span>
            {(mode === "simple" || mode === "transmit" || mode === "famous") && (
              <div className="flex gap-1">
                {mode === "simple" || mode === "transmit" ? (
                  <button
                    type="button"
                    className="chip min-h-8 px-3 text-xs"
                    onClick={() => useMorse.getState().clearDecoded()}
                    disabled={!decoded && current === "ROOT" && !typed}
                  >
                    Clear
                  </button>
                ) : null}
                {mode === "transmit" && target && (
                  <button
                    type="button"
                    className="chip min-h-8 px-3 text-xs"
                    onClick={() => setMode("transmit")}
                  >
                    New
                  </button>
                )}
                {mode === "famous" && (
                  <button
                    type="button"
                    data-famous-next
                    className="chip-on min-h-8 px-3 text-xs"
                    onClick={() => useMorse.getState().startFamous(true)}
                  >
                    Next
                  </button>
                )}
              </div>
            )}
          </div>
          {mode === "simple" ? (
            <DecodedLine />
          ) : mode === "transmit" ? (
            target ? <SentenceCoach text={target} typed={typed} /> : <DecodedLine />
          ) : mode === "famous" ? (
            <FamousReadout id={famousId} typed={typed} />
          ) : mode === "cipher" ? (
            <CipherReadout text={cipherText} typed={typed} done={cipherDone} date={cipherDate} />
          ) : mode === "qso" ? (
            <CipherReadout
              text={QSO_STORIES.find((q) => q.id === qsoId)?.text ?? ""}
              typed={typed}
              done={false}
              date={QSO_STORIES.find((q) => q.id === qsoId)?.title ?? ""}
            />
          ) : (
            <div>
              {mode === "drill" && status === "listen" ? (
                <div className="readout-letter">…</div>
              ) : mode === "ghost" ? (
                <div className="readout-letter">{ghostPhase === "watch" ? "WATCH" : "COPY"}</div>
              ) : targetKind === "word" ? (
                <div className="readout-letter">{typed || "—"}</div>
              ) : (
                <LiveTarget letter={target} />
              )}
              {targetKind === "word" && target && (
                <div className="font-mono mt-1.5 tracking-[0.16em]">
                  {typed}
                  <span className="text-subtle">{target.slice(typed.length)}</span>
                </div>
              )}
              {target &&
                targetKind === "letter" &&
                mode !== "blind" &&
                mode !== "ghost" &&
                !(mode === "drill" && status === "listen") && (
                  <div className="text-muted font-mono mt-1.5 tracking-[0.2em]">{pretty(CODES[target] || "")}</div>
                )}
              {mode === "ghost" && <div className="text-muted mt-2 text-xs">Copy the lit path, not the name.</div>}
            </div>
          )}
        </div>

        {mode !== "simple" && mode !== "transmit" && (
          <div className="glass grid grid-cols-2 gap-3 rounded-3xl p-4">
            <Stat label="Score" value={score} />
            <Stat label="Streak" value={streak} hot={streak >= 3} />
            <Stat label="Best" value={bestStreak} />
            <Stat label={mode === "rhythm" ? "Combo" : mode === "koch" ? "Hits" : "Combo"} value={mode === "koch" ? kochHits : mode === "rhythm" ? rhythmCombo : combo} />
          </div>
        )}

        {mode === "koch" && (
          <div className="glass rounded-3xl p-4">
            <span className="kicker">Unlocked</span>
            <p className="text-sm">
              {kochUnlocked} / 26 letters
            </p>
            <div className="bg-elevated mt-2 h-1.5 overflow-hidden rounded-full">
              <div
                className="bg-gold h-full"
                style={{ width: `${(kochUnlocked / 26) * 100}%` }}
              />
            </div>
          </div>
        )}

        {mode === "duel" && (
          <div className="glass rounded-3xl p-4">
            <span className="kicker">Bout</span>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-muted text-[10px] tracking-[0.16em] uppercase">You</div>
                <div className="text-2xl font-medium tabular-nums">{duelP1}</div>
              </div>
              <div className="text-muted text-sm">to</div>
              <div className="text-right">
                <div className="text-muted text-[10px] tracking-[0.16em] uppercase">{duelVs === "cpu" ? "CPU" : "P2"}</div>
                <div className="text-2xl font-medium tabular-nums">{duelP2}</div>
              </div>
            </div>
            <div className="mt-3 flex gap-1">
              <button
                className={cn("chip", duelVs === "cpu" && "chip-on")}
                onClick={() => useMorse.getState().setDuelVs("cpu")}
              >
                vs CPU
              </button>
              <button
                className={cn("chip", duelVs === "local" && "chip-on")}
                onClick={() => useMorse.getState().setDuelVs("local")}
              >
                Two paddles
              </button>
            </div>
            {duelVs === "local" && (
              <p className="text-muted mt-2 text-xs">P1 Space · P2 Enter. Tap · hold −.</p>
            )}
          </div>
        )}

        {(mode === "challenge" || mode === "drill" || mode === "blind" || mode === "rhythm") && (
          <div className="glass rounded-3xl p-4">
            <span className="kicker">Letter set</span>
            <div className="flex flex-wrap gap-1.5">
              {Object.keys(LEARNER_SETS).map((name) => (
                <button
                  key={name}
                  className={cn("chip capitalize", setName === name && "chip-on")}
                  onClick={() => useMorse.getState().setSetName(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>

      <aside className="pointer-events-auto absolute top-24 right-4 hidden w-[min(260px,28vw)] flex-col gap-3 lg:flex">
        <div className="glass rounded-3xl p-4">
          <span className="kicker">How to read the board</span>
          <HowToCopy />
          <ul className="mt-2.5 flex flex-col gap-1.5 text-sm">
            <li className="text-muted flex items-center gap-2">
              <i className="border-fg/50 inline-block size-3.5 rounded-full border" /> last step was a <b className="text-fg">dot ·</b>
            </li>
            <li className="text-muted flex items-center gap-2">
              <i className="border-fg/50 inline-block h-4 w-2.5 rounded-full border" /> last step was a <b className="text-fg">dash −</b>
            </li>
          </ul>
          <NextHint node={current} path={path} />
          <p className="mt-2 text-sm">{game?.blurb ?? "Just key. The tree lights the letter."}</p>
        </div>
        {mode === "transmit" && <TransmitBox disabled={transmitting} />}
        {mode === "qso" && (
          <div className="glass flex flex-col gap-1 rounded-3xl p-4">
            <span className="kicker">Traffic</span>
            {QSO_STORIES.map((q) => (
              <button
                key={q.id}
                className={cn("chip justify-start", qsoId === q.id && "chip-on")}
                onClick={() => useMorse.getState().startQso(q.id)}
              >
                {q.title}
              </button>
            ))}
          </div>
        )}
        {mode === "famous" && (
          <div className="glass rounded-3xl p-4">
            <span className="kicker">On the wire</span>
            <p className="text-muted mt-1 text-sm leading-snug">
              Key the historic text one letter at a time. Next deals a new signal — never one of the last seven.
            </p>
          </div>
        )}
        {mode === "cipher" && cipherDone && (
          <button
            className="chip-on w-full rounded-2xl py-2.5 text-sm font-medium"
            onClick={() => {
              const ms = Math.round((performance.now() - useMorse.getState().cipherStart) / 1000);
              void navigator.clipboard.writeText(
                `I copied the ${cipherDate} Morse Code cipher in ${ms}s.`,
              );
            }}
          >
            Copy result
          </button>
        )}
      </aside>

      <footer className="pointer-events-none absolute right-0 bottom-[max(1rem,env(safe-area-inset-bottom))] left-0 z-20 flex flex-col items-center gap-2.5 px-4">
        {mode === "transmit" && !target && (
          <div className="pointer-events-auto w-full max-w-sm lg:hidden" data-overlay data-no-key>
            <TransmitBox disabled={transmitting} />
          </div>
        )}
        {mode === "rhythm" && (
          <div className="pointer-events-auto w-full" data-overlay>
            <RhythmLane />
          </div>
        )}
        <div className="pointer-events-auto w-full max-w-sm" data-overlay>
          <CompactReadout />
        </div>
        {listening && (
          <div className="pointer-events-auto" data-overlay>
            <AirMeter level={listenLevel} hot={airTone} />
          </div>
        )}
        <p
          className={cn(
            "text-sm tracking-wide",
            status === "correct" && "text-ok",
            status === "miss" && "text-miss",
            status !== "correct" && status !== "miss" && "text-muted",
          )}
        >
          {message}
        </p>
        <div className="pointer-events-auto flex items-center gap-3">
          <KeyPad who={1} label="KEY" hint="tap ·   hold −" />
          {mode === "duel" && duelVs === "local" && (
            <KeyPad who={2} label="P2" hint="Enter paddle" />
          )}
        </div>
        <p className="text-subtle text-2xs">
          Space / tap the board or paddle
          {mode === "duel" && duelVs === "local" ? " · P2 uses Enter" : ""}
          {" · drag the card to tilt · "}
          <kbd className="border-border rounded-md border px-1.5">.</kbd>{" "}
          <kbd className="border-border rounded-md border px-1.5">-</kbd>
        </p>
      </footer>

      {badgeToast && (
        <div className="glass pointer-events-none absolute bottom-36 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2">
          <Award className="text-gold size-4" />
          <span className="text-sm">{BADGE_DEFS.find((b) => b.id === badgeToast)?.label}</span>
        </div>
      )}
    </div>
  );
}

function OverlayFrame({
  variant = "right",
  className,
  children,
  ...rest
}: {
  variant?: "center" | "right";
  className?: string;
  children: ReactNode;
} & ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (ref.current) overlayIn(ref.current, variant);
  }, [variant]);
  return (
    <div ref={ref} className={className} {...rest}>
      {children}
    </div>
  );
}

function LiveTarget({ letter }: { letter: string | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  useTargetPulse(letter, ref);
  return (
    <div className="readout-letter text-gold" data-live-target={letter ?? ""}>
      <span ref={ref} className="inline-block origin-center">
        {letter || "—"}
      </span>
    </div>
  );
}

function SentenceCoach({ text, typed, compact }: { text: string; typed: string; compact?: boolean }) {
  const { index: i, letter: need } = nextNeeded(text, typed);
  const code = need ? CODES[need] ?? "" : "";
  const done = !need;
  return (
    <div data-compose data-compose-letter={need || "done"}>
      {compact ? (
        <div className="text-gold flex items-baseline gap-2 text-xl font-medium leading-none tracking-wide">
          <span>{done ? "✓" : need}</span>
          {code ? <span className="font-mono text-sm tracking-[0.2em]">{pretty(code)}</span> : null}
        </div>
      ) : (
        <>
          <div className="readout-letter text-gold">{done ? "✓" : need}</div>
          {code ? <div className="text-gold font-mono mt-1 tracking-[0.2em]">{pretty(code)}</div> : null}
        </>
      )}
      <div
        className={cn(
          "font-mono tracking-[0.12em] break-all",
          compact ? "mt-1 truncate text-xs" : "mt-2.5 text-sm leading-relaxed",
        )}
      >
        {text.split("").map((ch, idx) => (
          <span
            key={idx}
            className={
              idx < typed.length ? "text-fg" : idx === i ? "text-gold" : "text-subtle"
            }
          >
            {ch === " " ? " " : ch}
          </span>
        ))}
      </div>
    </div>
  );
}

function LastSend() {
  const lastLetter = useMorse((s) => s.lastLetter);
  const lastCode = useMorse((s) => s.lastCode);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !lastLetter) return;
    overlayIn(el, "right");
  }, [lastLetter, lastCode]);
  if (!lastLetter || !lastCode) return null;
  return (
    <div
      ref={ref}
      data-last-send
      data-last-letter={lastLetter}
      data-last-code={lastCode}
      className="glass pointer-events-none absolute right-3 z-20 flex w-auto min-w-[4.5rem] flex-col items-center rounded-2xl px-2.5 py-2 max-lg:bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] lg:right-72 lg:bottom-36 lg:min-w-[5.5rem] lg:py-2.5"
    >
      <span className="kicker mb-1.5">Last</span>
      <div className="flex min-h-5 flex-nowrap items-center justify-center gap-1">
        {lastCode.split("").map((sym, i) =>
          sym === "." ? (
            <i key={i} className="bg-gold block size-2.5 rounded-full" />
          ) : (
            <i key={i} className="bg-gold block h-2.5 w-5 rounded-full" />
          ),
        )}
      </div>
      <b className="text-gold mt-1.5 text-xl font-semibold leading-none">{lastLetter}</b>
    </div>
  );
}

function Stat({ label, value, hot }: { label: string; value: number; hot?: boolean }) {
  return (
    <div>
      <em className="text-muted block text-[10px] tracking-[0.16em] not-italic uppercase">{label}</em>
      <b className={cn("text-[22px] font-semibold tabular-nums", hot && "text-ok")}>{value}</b>
    </div>
  );
}

function IconBtn({
  active,
  onClick,
  label,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <button className={cn("chip min-w-10", active && "chip-on")} onClick={onClick} title={label}>
      {children}
    </button>
  );
}

function CipherReadout({
  text,
  typed,
  done,
  date,
}: {
  text: string;
  typed: string;
  done: boolean;
  date: string;
}) {
  return (
    <div>
      <div className="text-muted mb-1 text-[11px]">{date}</div>
      <div className="font-mono text-sm leading-relaxed tracking-[0.12em] break-all">
        {text.split("").map((ch, i) => {
          const got = typed[i];
          if (ch === " ") return <span key={i}> </span>;
          if (got) return <span key={i}>{ch}</span>;
          return (
            <span key={i} className="text-subtle">
              ·
            </span>
          );
        })}
      </div>
      {done && <p className="text-ok mt-2 text-xs">Copied.</p>}
    </div>
  );
}

function FamousReadout({ id, typed, compact }: { id: string; typed: string; compact?: boolean }) {
  const signal = famousById(id);
  const done = !nextNeeded(signal.send, typed).letter;
  const { n, of } = famousOrdinal(signal.id);
  return (
    <div data-famous={signal.id} data-famous-letter={nextNeeded(signal.send, typed).letter || "done"}>
      <div className="text-muted text-[11px] tracking-wide">
        {n} / {of} · {signal.date}
      </div>
      <h2 className={cn("text-gold mt-0.5 font-medium leading-snug", compact ? "truncate text-sm" : "text-base")}>
        {signal.headline}
      </h2>
      {signal.motif ? (
        <div className="text-gold font-mono mt-1 tracking-[0.18em]">{signal.motif}</div>
      ) : null}
      {!compact && (
        <>
          <p className="text-muted mt-1.5 text-xs leading-snug">{signal.from}</p>
          <p className="text-fg mt-1.5 text-xs leading-relaxed">{signal.blurb}</p>
        </>
      )}
      <div className={cn(compact ? "mt-1.5" : "mt-3")}>
        <SentenceCoach text={signal.send} typed={typed} compact={compact} />
      </div>
      {done && <p className="text-ok mt-2 text-xs">Copied. Next signal incoming…</p>}
    </div>
  );
}

function SettingsPanel({ pace }: { pace: Pace }) {
  const current = PACE_PRESETS[pace];
  const originBottom = useMorse((s) => s.originBottom);
  const mirrorX = useMorse((s) => s.mirrorX);
  return (
    <OverlayFrame
      variant="right"
      className="glass pointer-events-auto absolute top-20 right-4 z-30 max-h-[min(36rem,calc(100dvh-7rem))] w-[min(360px,calc(100%-2rem))] overflow-y-auto rounded-3xl p-4"
      data-overlay
      data-settings
    >
      <p className="text-muted mb-1 text-kicker tracking-kicker uppercase">Settings</p>
      <h2 className="mb-1 text-sm font-medium">Board</h2>
      <p className="text-muted mb-2 text-xs leading-snug">Flip the tree to match how you hold the card.</p>
      <div className="mb-4 flex flex-col gap-1.5">
        <button
          type="button"
          data-origin-toggle
          aria-pressed={originBottom}
          className={cn(
            "rounded-2xl border border-border px-3 py-2.5 text-left text-sm",
            originBottom ? "bg-accent text-accent-fg" : "hover:bg-elevated",
          )}
          onClick={() => useMorse.getState().toggleOrigin()}
        >
          Start at the bottom
          <span className={cn("mt-0.5 block text-xs", originBottom ? "text-accent-fg/70" : "text-muted")}>
            Antenna at the foot. The tree grows up.
          </span>
        </button>
        <button
          type="button"
          data-mirror-toggle
          aria-pressed={mirrorX}
          className={cn(
            "rounded-2xl border border-border px-3 py-2.5 text-left text-sm",
            mirrorX ? "bg-accent text-accent-fg" : "hover:bg-elevated",
          )}
          onClick={() => useMorse.getState().toggleMirror()}
        >
          Reverse left and right
          <span className={cn("mt-0.5 block text-xs", mirrorX ? "text-accent-fg/70" : "text-muted")}>
            Dots and dashes swap sides of the antenna.
          </span>
        </button>
      </div>
      <h2 className="mb-1 text-sm font-medium">Pace</h2>
      <p className="text-muted mb-3 text-xs leading-snug">
        Letter pause and dash hold. Hold the key until the dash tick — then let go.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {PACE_IDS.map((id) => {
          const preset = PACE_PRESETS[id];
          const on = pace === id;
          return (
            <button
              key={id}
              type="button"
              data-pace={id}
              className={cn(
                "rounded-2xl border border-border px-3 py-3 text-left transition-colors duration-(--motion-quick)",
                on ? "bg-accent text-accent-fg" : "hover:bg-elevated",
              )}
              onClick={() => {
                useMorse.getState().setPace(id);
                if (!useMorse.getState().muted) readyTick();
              }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium">{preset.label}</span>
                <span className={cn("font-mono text-2xs tabular-nums", on ? "text-accent-fg/70" : "text-subtle")}>
                  {preset.pauseLabel}
                </span>
              </div>
              <p className={cn("mt-1 text-xs leading-snug", on ? "text-accent-fg/70" : "text-muted")}>
                {preset.blurb}
              </p>
              <p className={cn("mt-1.5 font-mono text-2xs tabular-nums", on ? "text-accent-fg/80" : "text-subtle")}>
                Dash − {preset.dashLabel}
              </p>
            </button>
          );
        })}
      </div>
      <p className="text-muted mt-3 text-xs leading-snug">
        {current.label}: {current.pauseLabel} between letters, dash latches at {current.dashLabel}. A longer quiet inserts a word space.
      </p>
    </OverlayFrame>
  );
}

function BadgePanel({ badges }: { badges: string[] }) {
  const silentMs = useMorse((s) => s.silentMs);
  return (
    <OverlayFrame
      variant="right"
      className="glass pointer-events-auto absolute top-20 right-4 z-30 w-[min(320px,calc(100%-2rem))] rounded-3xl p-4"
      data-overlay
    >
      <p className="text-muted mb-3 text-kicker tracking-kicker uppercase">Badges</p>
      <ul className="flex flex-col gap-2">
        {BADGE_DEFS.map((b) => {
          const on = badges.includes(b.id);
          return (
            <li key={b.id} className="flex items-start gap-2">
              <Award className={cn("mt-0.5 size-4", on ? "text-gold" : "text-subtle")} />
              <div>
                <div className={cn("text-sm", on ? "text-fg" : "text-muted")}>{b.label}</div>
                <div className="text-subtle text-xs">
                  {b.id === "silent-hour"
                    ? `${b.hint} · ${Math.floor(silentMs / 60000)}m`
                    : b.hint}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </OverlayFrame>
  );
}

const DEFAULT_SENTENCE = "HELLO THERE";

function TransmitBox({ disabled }: { disabled: boolean }) {
  const [text, setText] = useState("");
  const usingDefault = text.length === 0;
  const shown = usingDefault ? DEFAULT_SENTENCE : text;

  const take = (raw: string) => {
    const next = raw.toUpperCase().replace(/[^A-Z ]/g, "");
    setText(next.trim() ? next : "");
  };

  return (
    <form
      className="glass flex flex-col gap-2 rounded-3xl p-4"
      onSubmit={(e) => {
        e.preventDefault();
        useMorse.getState().startCompose(shown);
      }}
    >
      <span className="kicker">Sentence</span>
      <input
        value={shown}
        disabled={disabled}
        onFocus={(e) => {
          if (!usingDefault) return;
          const el = e.currentTarget;
          requestAnimationFrame(() => el.select());
        }}
        onMouseUp={(e) => {
          if (usingDefault) e.preventDefault();
        }}
        onChange={(e) => {
          const v = e.target.value.toUpperCase();
          if (usingDefault) {
            let typed = v;
            if (v === DEFAULT_SENTENCE) return;
            if (v.startsWith(DEFAULT_SENTENCE)) typed = v.slice(DEFAULT_SENTENCE.length);
            else if (v.endsWith(DEFAULT_SENTENCE)) typed = v.slice(0, -DEFAULT_SENTENCE.length);
            else typed = v.replaceAll(DEFAULT_SENTENCE, "");
            take(typed);
            return;
          }
          take(v);
        }}
        placeholder={DEFAULT_SENTENCE}
        maxLength={usingDefault ? DEFAULT_SENTENCE.length + 1 : 80}
        data-compose-input
        className="bg-bg rounded-xl border border-border px-3 py-2.5 tracking-[0.12em] uppercase outline-none"
      />
      <div className="flex gap-1.5">
        <button type="submit" disabled={disabled} className="chip-on flex-1 rounded-xl py-2 text-sm font-semibold">
          Send
        </button>
        <button
          type="button"
          disabled={disabled}
          className="chip flex-1 rounded-xl py-2 text-sm"
          onClick={() => useMorse.getState().queueTransmit(shown)}
        >
          {disabled ? "On air…" : "Play"}
        </button>
      </div>
    </form>
  );
}

function KeyPad({ who, label, hint }: { who: 1 | 2; label: string; hint: string }) {
  const keyDown = useMorse((s) => (who === 1 ? s.keyDown : false));
  const dashLatched = useMorse((s) => (who === 1 ? s.dashLatched : s.p2DashLatched));
  const [held, setHeld] = useState(false);
  const started = useRef(0);
  const commitTimer = useRef(0);
  const dashTimer = useRef(0);
  const btnRef = useRef<HTMLButtonElement>(null);
  const down = who === 1 ? keyDown || held || isPaddleHeld() : held;

  const start = async () => {
    if (who === 1) {
      await startPaddle();
      setHeld(true);
      return;
    }
    if (started.current) return;
    started.current = performance.now();
    clearTimeout(commitTimer.current);
    clearTimeout(dashTimer.current);
    const hold = timingOf(useMorse.getState().pace).ditMaxMs;
    dashTimer.current = window.setTimeout(() => useMorse.getState().latchDash(who), hold);
    useMorse.getState().press(who);
    setHeld(true);
    await resumeAudio();
    if (!started.current) return;
    if (!useMorse.getState().muted) toneOn();
  };

  const stop = () => {
    if (who === 1) {
      stopPaddle();
      setHeld(false);
      return;
    }
    if (!started.current) return;
    const heldMs = performance.now() - started.current;
    started.current = 0;
    setHeld(false);
    clearTimeout(dashTimer.current);
    toneOff();
    useMorse.getState().release(heldMs, who);
    clearTimeout(commitTimer.current);
    const gap = timingOf(useMorse.getState().pace).letterGapMs;
    commitTimer.current = window.setTimeout(() => useMorse.getState().commit(who), gap);
  };

  const startRef = useRef(start);
  const stopRef = useRef(stop);
  startRef.current = start;
  stopRef.current = stop;

  useEffect(() => {
    const el = btnRef.current;
    if (!el) return;
    return bindHoldSurface(el, {
      onStart: () => void startRef.current(),
      onEnd: () => stopRef.current(),
    });
  }, [who]);

  useEffect(() => {
    const isInput = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      return el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isInput(e.target)) return;
      if (who === 1 && (e.key === " " || e.key === "j" || e.key === "J")) {
        e.preventDefault();
        void start();
      }
      if (who === 2 && e.key === "Enter") {
        e.preventDefault();
        void start();
      }
      if (who === 1 && e.key === ".") {
        e.preventDefault();
        clearTimeout(commitTimer.current);
        void blip(".", useMorse.getState().muted);
        useMorse.getState().addSymbol(".");
        const gap = timingOf(useMorse.getState().pace).letterGapMs;
        commitTimer.current = window.setTimeout(() => useMorse.getState().commit(1), gap);
      }
      if (who === 1 && (e.key === "-" || e.key === "_")) {
        e.preventDefault();
        clearTimeout(commitTimer.current);
        void blip("-", useMorse.getState().muted);
        useMorse.getState().addSymbol("-");
        const gap = timingOf(useMorse.getState().pace).letterGapMs;
        commitTimer.current = window.setTimeout(() => useMorse.getState().commit(1), gap);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (isInput(e.target)) return;
      if (who === 1 && (e.key === " " || e.key === "j" || e.key === "J")) {
        e.preventDefault();
        stop();
      }
      if (who === 2 && e.key === "Enter") {
        e.preventDefault();
        stop();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onUp);
      clearTimeout(dashTimer.current);
      clearTimeout(commitTimer.current);
    };
  }, [who]);

  return (
    <button
      ref={btnRef}
      id={who === 1 ? "morse-key" : "morse-key-p2"}
      type="button"
      aria-label={who === 1 ? "Morse key" : "Player two key"}
      className="morse-key select-none"
      draggable={false}
      onPointerDown={(e) => {
        if (e.pointerType === "touch") {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        void start();
      }}
      onPointerUp={(e) => {
        if (e.pointerType === "touch") return;
        e.stopPropagation();
        stop();
      }}
      onPointerCancel={(e) => {
        if (e.pointerType === "touch") return;
        stop();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "touch") return;
        if (down) stop();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span
        className={cn("key-glass", down && "key-glass-down", dashLatched && "key-glass-dash")}
        data-dash={dashLatched ? "on" : "off"}
      >
        <b className="text-[15px] tracking-[0.28em]">{dashLatched ? "DASH" : down ? "HOLD" : label}</b>
        <small className="text-muted mt-1 tracking-wide">{dashLatched ? "release −" : hint}</small>
      </span>
    </button>
  );
}

function NextHint({ node, path }: { node: string; path: string }) {
  const { dot, dash } = nextBranches(node);
  if (!dot && !dash) {
    return (
      <p className="text-muted mt-2 text-xs">
        {path ? "Leaf — pause to commit this letter." : "Start at the antenna."}
      </p>
    );
  }
  return (
    <p className="text-muted mt-2 font-mono text-xs tracking-wide">
      {dot ? <span>· {dot} </span> : null}
      {dot && dash ? <span className="text-subtle"> · </span> : null}
      {dash ? <span>− {dash}</span> : null}
    </p>
  );
}

function CompactReadout() {
  const mode = useMorse((s) => s.mode);
  const decoded = useMorse((s) => s.decoded);
  const target = useMorse((s) => s.target);
  const targetKind = useMorse((s) => s.targetKind);
  const typed = useMorse((s) => s.typed);
  const status = useMorse((s) => s.status);
  const ghostPhase = useMorse((s) => s.ghostPhase);
  const score = useMorse((s) => s.score);
  const streak = useMorse((s) => s.streak);
  const qsoId = useMorse((s) => s.qsoId);
  const famousId = useMorse((s) => s.famousId);
  const listening = useMorse((s) => s.listening);

  let line = decoded || "waiting…";
  if (mode === "drill" && status === "listen") line = "Listen…";
  else if (mode === "ghost") line = ghostPhase === "watch" ? "Watch the path" : "Copy the path";
  else if (mode === "cipher") line = typed || "Key the sentence";
  else if (mode === "qso") line = typed || QSO_STORIES.find((q) => q.id === qsoId)?.title || "Traffic";
  else if (mode === "famous") line = famousById(famousId).headline;
  else if (mode === "transmit") line = "Type a sentence";
  else if (mode !== "simple") {
    line = targetKind === "word" ? `${typed || ""}${(target ?? "").slice(typed.length)}` : target || "—";
  }

  return (
    <div
      data-compact-readout
      className={cn(
        "glass flex w-full justify-between gap-3 rounded-2xl px-4 py-2.5",
        mode === "famous" ? "items-start md:hidden" : "items-center lg:hidden",
      )}
    >
      <div className="min-w-0 flex-1">
        <span className="kicker mb-0">
          {mode === "simple"
            ? listening
              ? "Air copy"
              : "Decoded"
            : mode === "transmit"
              ? "Send"
              : mode === "famous"
                ? "Famous"
                : "Target"}
        </span>
        {mode === "simple" ? (
          <DecodedLine compact />
        ) : mode === "transmit" && target ? (
          <SentenceCoach text={target} typed={typed} compact />
        ) : mode === "famous" ? (
          <FamousReadout id={famousId} typed={typed} compact />
        ) : (
          <div className="font-mono truncate text-sm tracking-wide">{line}</div>
        )}
      </div>
      {(mode === "simple" || mode === "transmit" || mode === "famous") && (
        <div className="flex shrink-0 items-center gap-1">
          {(mode === "simple" || mode === "transmit") && (
            <button
              type="button"
              className="chip min-h-8 shrink-0 px-3 text-xs"
              onClick={() => useMorse.getState().clearDecoded()}
            >
              Clear
            </button>
          )}
          {mode === "transmit" && target && (
            <button
              type="button"
              className="chip min-h-8 shrink-0 px-3 text-xs"
              onClick={() => useMorse.getState().setMode("transmit")}
            >
              New
            </button>
          )}
          {mode === "famous" && (
            <button
              type="button"
              data-famous-next
              className="chip-on min-h-8 shrink-0 px-3 text-xs"
              onClick={() => useMorse.getState().startFamous(true)}
            >
              Next
            </button>
          )}
        </div>
      )}
      {mode !== "simple" && mode !== "transmit" && mode !== "famous" && (
        <div className="text-right">
          <span className="kicker mb-0">Score</span>
          <b className="block text-sm font-semibold tabular-nums">
            {score}
            {streak > 0 ? <span className="text-ok ml-1">×{streak}</span> : null}
          </b>
        </div>
      )}
    </div>
  );
}

function DecodedLine({ compact }: { compact?: boolean }) {
  const decoded = useMorse((s) => s.decoded);
  const current = useMorse((s) => s.current);
  const status = useMorse((s) => s.status);
  const live = status === "keying" && current !== "ROOT" ? current : null;
  const empty = !decoded && !live;
  let lastLetterAt = -1;
  for (let i = 0; i < decoded.length; i++) if (decoded[i] !== " ") lastLetterAt = i;
  return (
    <div
      className={cn(
        "font-mono tracking-[0.12em]",
        compact ? "truncate text-sm whitespace-nowrap" : "break-all text-xl",
      )}
    >
      {empty && (
        <span className="text-subtle font-sans tracking-normal">waiting…</span>
      )}
      {decoded.split("").map((ch, i) =>
        ch === " " ? (
          <span key={i} className="inline-block w-2.5" />
        ) : (
          <span
            key={i}
            className={cn(status === "commit" && i === lastLetterAt && "text-confirm")}
          >
            {ch}
          </span>
        ),
      )}
      {live && <span className="text-track">{live}</span>}
    </div>
  );
}

function useAirCopy() {
  const listening = useMorse((s) => s.listening);
  useEffect(() => {
    if (!listening) return;
    let cancelled = false;
    let stop: (() => void) | undefined;
    void (async () => {
      try {
        const handle = await startAirCopy({
          onSymbol: (sym) => {
            if (useMorse.getState().keyDown) return;
            useMorse.getState().addSymbol(sym);
          },
          onCommit: () => useMorse.getState().commit(1),
          onLevel: (n) => {
            const st = useMorse.getState();
            if (Math.abs(st.listenLevel - n) < 0.06) return;
            st.setListenMeter(n, st.airTone);
          },
          onTone: (on) => useMorse.getState().setListenMeter(useMorse.getState().listenLevel, on),
          shouldIgnore: () => useMorse.getState().keyDown || useMorse.getState().transmitting,
          letterGapMs: () => timingOf(useMorse.getState().pace).letterGapMs,
          ditMaxMs: () => timingOf(useMorse.getState().pace).ditMaxMs,
        });
        stop = handle;
        if (cancelled) handle();
      } catch {
        if (!cancelled) {
          useMorse.getState().failListen("Mic blocked — allow it to copy a nearby key");
        }
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [listening]);
}

function AirMeter({ level, hot }: { level: number; hot: boolean }) {
  return (
    <div className="glass flex items-center gap-2 rounded-full px-3 py-1.5">
      <Mic className={cn("size-3.5", hot ? "text-gold" : "text-muted")} />
      <span className="text-kicker tracking-kicker text-muted uppercase">Air</span>
      <span className="bg-elevated h-1.5 w-16 overflow-hidden rounded-full">
        <span
          className="bg-gold block h-full rounded-full"
          style={{ width: `${Math.round(Math.min(1, hot ? Math.max(level, 0.35) : level) * 100)}%` }}
        />
      </span>
    </div>
  );
}

function useDismissOverlays() {
  const gamesOpen = useMorse((s) => s.gamesOpen);
  const badgesOpen = useMorse((s) => s.badgesOpen);
  const menuOpen = useMorse((s) => s.menuOpen);
  const settingsOpen = useMorse((s) => s.settingsOpen);
  const open = gamesOpen || badgesOpen || menuOpen || settingsOpen;
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("[data-overlay]")) return;
      useMorse.setState({ gamesOpen: false, badgesOpen: false, menuOpen: false, settingsOpen: false });
    };
    const id = window.setTimeout(() => window.addEventListener("pointerdown", onDown), 80);
    return () => {
      clearTimeout(id);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);
}

function useDrillPlayer() {
  const mode = useMorse((s) => s.mode);
  const status = useMorse((s) => s.status);
  const target = useMorse((s) => s.target);
  const targetKind = useMorse((s) => s.targetKind);
  const muted = useMorse((s) => s.muted);
  const pace = useMorse((s) => s.pace);

  useEffect(() => {
    if (mode !== "drill" || status !== "listen" || !target) return;
    let cancelled = false;
    void (async () => {
      await resumeAudio();
      await new Promise((r) => setTimeout(r, 280));
      if (cancelled) return;
      if (targetKind === "word") {
        await playLetterSequence(target, {
          pace,
          muted,
          cancelled: () => cancelled,
          onLetter: (ch) => useMorse.getState().playPath(CODES[ch]!, ch),
        });
      } else {
        useMorse.getState().playPath(CODES[target]!, target);
        await playCode(CODES[target]!, { pace, muted });
      }
      if (!cancelled) {
        useMorse.setState({
          status: "idle",
          trail: ["ROOT"],
          current: "ROOT",
          path: "",
          message: "Your turn — key it back",
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, status, target, targetKind, muted, pace]);
}

function useTransmitPlayer() {
  const transmitting = useMorse((s) => s.transmitting);
  const queue = useMorse((s) => s.transmitQueue);
  const muted = useMorse((s) => s.muted);

  useEffect(() => {
    if (!transmitting || !queue.length) return;
    let cancelled = false;
    void (async () => {
      await resumeAudio();
      let tape = "";
      for (const item of queue) {
        if (cancelled) return;
        if (item.type === "space") {
          tape += " ";
          useMorse.setState({ decoded: tape });
          await new Promise((r) => setTimeout(r, 420));
          continue;
        }
        useMorse.getState().playPath(item.code, item.letter);
        await playCode(item.code, { wpm: 16, muted });
        tape += item.letter;
        useMorse.setState({ decoded: tape, lastLetter: item.letter, lastCode: item.code });
        await new Promise((r) => setTimeout(r, 280));
        useMorse.setState({ trail: ["ROOT"], current: "ROOT", path: "" });
        await new Promise((r) => setTimeout(r, 160));
      }
      if (!cancelled) useMorse.getState().finishTransmit();
    })();
    return () => {
      cancelled = true;
    };
  }, [transmitting, queue, muted]);
}

function useGhostPlayer() {
  const mode = useMorse((s) => s.mode);
  const ghostPhase = useMorse((s) => s.ghostPhase);
  const ghostCode = useMorse((s) => s.ghostCode);
  const ghostRound = useMorse((s) => s.ghostRound);
  const muted = useMorse((s) => s.muted);
  const pace = useMorse((s) => s.pace);

  useEffect(() => {
    if (mode !== "ghost" || ghostPhase !== "watch" || !ghostCode) return;
    let cancelled = false;
    void (async () => {
      void resumeAudio();
      await new Promise((r) => setTimeout(r, 180));
      if (cancelled) return;
      const t = playTimingOf(pace);
      let acc = "";
      for (const sym of ghostCode) {
        if (cancelled) return;
        acc += sym;
        const { trail } = walk(acc);
        useMorse.setState({
          path: acc,
          trail,
          current: trail[trail.length - 1] || "ROOT",
        });
        if (!muted) toneOn();
        await new Promise((r) => setTimeout(r, sym === "-" ? t.dahMs : t.ditMs));
        toneOff();
        await new Promise((r) => setTimeout(r, t.intraMs));
      }
      if (!cancelled) useMorse.getState().ghostReady();
    })();
    return () => {
      cancelled = true;
      toneOff();
    };
  }, [mode, ghostPhase, ghostCode, ghostRound, muted, pace]);
}

function useDuelCpu() {
  const mode = useMorse((s) => s.mode);
  const cpuAt = useMorse((s) => s.cpuAt);
  const duelLock = useMorse((s) => s.duelLock);
  const duelVs = useMorse((s) => s.duelVs);

  useEffect(() => {
    if (mode !== "duel" || duelVs !== "cpu" || duelLock || !cpuAt) return;
    const delay = Math.max(0, cpuAt - performance.now());
    const t = window.setTimeout(() => useMorse.getState().cpuScore(), delay);
    return () => clearTimeout(t);
  }, [mode, cpuAt, duelLock, duelVs]);
}

function useSilentClock() {
  const muted = useMorse((s) => s.muted);
  const keyDown = useMorse((s) => s.keyDown);
  useEffect(() => {
    if (!muted || !keyDown) return;
    const t0 = performance.now();
    return () => useMorse.getState().addSilent(performance.now() - t0);
  }, [muted, keyDown]);
}
