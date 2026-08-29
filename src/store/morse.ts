import { create } from "zustand";
import {
  CHILDREN,
  CODES,
  KOCH_LETTERS,
  LEARNER_SETS,
  LETTERS,
  WORDS,
  pick,
  nextNeeded,
  pretty,
  walk,
} from "@/lib/morse/data";
import {
  type BadgeId,
  dailySentence,
  famousById,
  hasSos,
  isPangram,
  nextFamous,
  QSO_STORIES,
} from "@/lib/morse/content";
import { loadSaved, writeSaved } from "@/lib/morse/persist";
import { dashLatchTick, readyTick } from "@/lib/morse/audio";
import { DEFAULT_PACE, PACE_PRESETS, type Pace } from "@/lib/morse/pace";

export const COMMIT_MS = PACE_PRESETS.amateur.letterGapMs;
export const DIT_MAX_MS = PACE_PRESETS.amateur.ditMaxMs;
export const WORD_GAP_MS = PACE_PRESETS.amateur.wordGapMs;

let spaceTimer = 0;
let famousTimer = 0;

function clearSpaceTimer() {
  if (spaceTimer) {
    window.clearTimeout(spaceTimer);
    spaceTimer = 0;
  }
}

function currentTiming() {
  return PACE_PRESETS[useMorse.getState().pace] ?? PACE_PRESETS.amateur;
}

function armWordSpace() {
  clearSpaceTimer();
  spaceTimer = window.setTimeout(() => {
    spaceTimer = 0;
    useMorse.getState().insertSpace();
  }, currentTiming().wordGapMs);
}

function cueReady() {
  if (useMorse.getState().muted) return;
  readyTick(false);
}

export type Mode =
  | "simple"
  | "challenge"
  | "drill"
  | "transmit"
  | "koch"
  | "blind"
  | "rhythm"
  | "ghost"
  | "qso"
  | "duel"
  | "cipher"
  | "famous";

export type RhythmNote = {
  id: number;
  sym: "." | "-";
  spawn: number;
  hitAt: number;
  consumed: boolean;
  letterStart: boolean;
};

type TransmitItem =
  | { type: "space" }
  | { type: "letter"; letter: string; code: string };

function poolFor(setName: string, kochUnlocked: number, mode: Mode) {
  if (mode === "koch") return [...KOCH_LETTERS.slice(0, Math.max(2, kochUnlocked))];
  return LEARNER_SETS[setName] ?? LETTERS;
}

export type MorseState = {
  mode: Mode;
  setName: string;
  path: string;
  trail: string[];
  current: string;
  decoded: string;
  lastLetter: string | null;
  lastCode: string;
  confirmedLetter: string | null;
  confirmPulse: number;
  keyDown: boolean;
  dashLatched: boolean;
  p2DashLatched: boolean;
  muted: boolean;
  score: number;
  streak: number;
  bestStreak: number;
  combo: number;
  target: string | null;
  targetKind: "letter" | "word";
  typed: string;
  transmitQueue: TransmitItem[];
  transmitting: boolean;
  hints: boolean;
  labels: boolean;
  status: "idle" | "keying" | "commit" | "correct" | "miss" | "listen" | "watch";
  flash: "correct" | "miss" | null;
  message: string;
  badges: BadgeId[];
  badgeToast: BadgeId | null;
  lettersUsed: string;
  silentMs: number;
  kochUnlocked: number;
  kochHits: number;
  ghostCode: string;
  ghostPhase: "watch" | "copy";
  ghostRound: number;
  qsoId: string;
  famousId: string;
  famousRecent: string[];
  duelVs: "cpu" | "local";
  duelP1: number;
  duelP2: number;
  p2Path: string;
  p2Current: string;
  cpuAt: number;
  duelLock: boolean;
  cipherDate: string;
  cipherText: string;
  cipherStart: number;
  cipherMisses: number;
  cipherDone: boolean;
  wordClean: boolean;
  rhythmNotes: RhythmNote[];
  rhythmCombo: number;
  rhythmRunning: boolean;
  gamesOpen: boolean;
  badgesOpen: boolean;
  menuOpen: boolean;
  settingsOpen: boolean;
  pace: Pace;
  originBottom: boolean;
  mirrorX: boolean;
  hydrated: boolean;
  listening: boolean;
  listenLevel: number;
  airTone: boolean;
  listenError: string | null;

  hydrate: () => void;
  setMode: (mode: Mode) => void;
  setSetName: (name: string) => void;
  toggleMute: () => void;
  toggleHints: () => void;
  toggleLabels: () => void;
  toggleGames: () => void;
  toggleBadges: () => void;
  toggleMenu: () => void;
  toggleSettings: () => void;
  setPace: (pace: Pace) => void;
  toggleOrigin: () => void;
  toggleMirror: () => void;
  startCompose: (text: string) => void;
  clearDecoded: () => void;
  insertSpace: () => void;
  press: (who?: 1 | 2) => void;
  abortHold: () => void;
  release: (heldMs: number, who?: 1 | 2) => void;
  latchDash: (who?: 1 | 2) => void;
  addSymbol: (sym: "." | "-", who?: 1 | 2) => void;
  walkSymbol: (sym: "." | "-") => void;
  commit: (who?: 1 | 2) => void;
  playPath: (code: string, letter?: string | null) => void;
  queueTransmit: (text: string) => void;
  finishTransmit: () => void;
  selectNode: (id: string) => void;
  resetPath: (who?: 1 | 2) => void;
  award: (id: BadgeId) => void;
  addSilent: (ms: number) => void;
  startRhythm: () => void;
  rhythmHit: (sym: "." | "-", now: number) => "hit" | "miss" | "none";
  rhythmMissNote: (id: number) => void;
  nextGhost: () => void;
  ghostReady: () => void;
  startQso: (id?: string) => void;
  startFamous: (advance?: boolean) => void;
  startDuelRound: () => void;
  cpuScore: () => void;
  setDuelVs: (vs: "cpu" | "local") => void;
  startListen: () => void;
  stopListen: () => void;
  toggleListen: () => void;
  setListenMeter: (level: number, tone: boolean) => void;
  failListen: (message: string) => void;
};

function persist(s: MorseState) {
  writeSaved({
    bestStreak: s.bestStreak,
    score: s.score,
    kochUnlocked: s.kochUnlocked,
    badges: s.badges,
    silentMs: s.silentMs,
    lettersUsed: s.lettersUsed,
    pace: s.pace,
    originBottom: s.originBottom,
    mirrorX: s.mirrorX,
    daily: s.cipherDone
      ? {
          date: s.cipherDate,
          complete: true,
          timeMs: Math.max(0, performance.now() - s.cipherStart),
          misses: s.cipherMisses,
        }
      : loadSaved().daily,
  });
}

const today = dailySentence();

export const useMorse = create<MorseState>((set, get) => ({
  mode: "simple",
  setName: "wave",
  path: "",
  trail: ["ROOT"],
  current: "ROOT",
  decoded: "",
  lastLetter: null,
  lastCode: "",
  confirmedLetter: null,
  confirmPulse: 0,
  keyDown: false,
  dashLatched: false,
  p2DashLatched: false,
  muted: false,
  score: 0,
  streak: 0,
  bestStreak: 0,
  combo: 0,
  target: null,
  targetKind: "letter",
  typed: "",
  transmitQueue: [],
  transmitting: false,
  hints: true,
  labels: true,
  status: "idle",
  flash: null,
  message: "Tap or hold the key. Short = ·    long = −",
  badges: [],
  badgeToast: null,
  lettersUsed: "",
  silentMs: 0,
  kochUnlocked: 2,
  kochHits: 0,
  ghostCode: "",
  ghostPhase: "watch",
  ghostRound: 0,
  qsoId: QSO_STORIES[0]!.id,
  famousId: "",
  famousRecent: [],
  duelVs: "cpu",
  duelP1: 0,
  duelP2: 0,
  p2Path: "",
  p2Current: "ROOT",
  cpuAt: 0,
  duelLock: false,
  cipherDate: today.date,
  cipherText: today.text,
  cipherStart: 0,
  cipherMisses: 0,
  cipherDone: false,
  wordClean: true,
  rhythmNotes: [],
  rhythmCombo: 0,
  rhythmRunning: false,
  gamesOpen: false,
  badgesOpen: false,
  menuOpen: false,
  settingsOpen: false,
  pace: DEFAULT_PACE,
  originBottom: false,
  mirrorX: false,
  hydrated: false,
  listening: false,
  listenLevel: 0,
  airTone: false,
  listenError: null,

  hydrate: () => {
    if (get().hydrated) return;
    const saved = loadSaved();
    const d = dailySentence();
    set({
      hydrated: true,
      score: saved.score,
      bestStreak: saved.bestStreak,
      kochUnlocked: saved.kochUnlocked,
      badges: saved.badges,
      silentMs: saved.silentMs,
      lettersUsed: saved.lettersUsed,
      pace: saved.pace,
      originBottom: saved.originBottom,
      mirrorX: saved.mirrorX,
      cipherDate: d.date,
      cipherText: d.text,
      cipherDone: saved.daily?.date === d.date && saved.daily.complete,
    });
  },

  toggleGames: () => set({ gamesOpen: !get().gamesOpen, badgesOpen: false, menuOpen: false, settingsOpen: false }),
  toggleBadges: () => set({ badgesOpen: !get().badgesOpen, gamesOpen: false, menuOpen: false, settingsOpen: false }),
  toggleMenu: () => set({ menuOpen: !get().menuOpen, gamesOpen: false, badgesOpen: false, settingsOpen: false }),
  toggleSettings: () => set({ settingsOpen: !get().settingsOpen, gamesOpen: false, badgesOpen: false, menuOpen: false }),
  setPace: (pace) => {
    set({ pace });
    writeSaved({ pace });
  },
  toggleOrigin: () => {
    const originBottom = !get().originBottom;
    set({ originBottom });
    writeSaved({ originBottom });
  },
  toggleMirror: () => {
    const mirrorX = !get().mirrorX;
    set({ mirrorX });
    writeSaved({ mirrorX });
  },
  startCompose: (text) => {
    const clean = text.toUpperCase().replace(/[^A-Z ]/g, "").replace(/\s+/g, " ").trim();
    if (!clean) return;
    let i = 0;
    while (clean[i] === " ") i += 1;
    const first = clean[i] ?? "";
    set({
      mode: "transmit",
      transmitting: false,
      transmitQueue: [],
      target: clean,
      targetKind: "word",
      typed: "",
      decoded: "",
      path: "",
      trail: ["ROOT"],
      current: "ROOT",
      status: "idle",
      flash: null,
      gamesOpen: false,
      menuOpen: false,
      settingsOpen: false,
      labels: true,
      message: first ? `Send  ${first}` : "Sentence ready",
    });
  },

  setMode: (mode) => {
    const s = get();
    const base = {
      mode,
      path: "",
      trail: ["ROOT"] as string[],
      current: "ROOT",
      p2Path: "",
      p2Current: "ROOT",
      status: "idle" as const,
      flash: null,
      typed: "",
      transmitting: false,
      transmitQueue: [] as TransmitItem[],
      gamesOpen: false,
      menuOpen: false,
      settingsOpen: false,
      dashLatched: false,
      p2DashLatched: false,
      rhythmRunning: false,
      rhythmNotes: [] as RhythmNote[],
      ...(mode !== "simple"
        ? { listening: false, listenLevel: 0, airTone: false }
        : {}),
    };

    if (mode === "simple") {
      set({
        ...base,
        target: null,
        labels: true,
        message: "Tap or hold the key. Short = ·    long = −",
      });
      return;
    }
    if (mode === "challenge" || mode === "blind" || mode === "koch") {
      const pool = poolFor(s.setName, s.kochUnlocked, mode);
      const target = pick(pool);
      set({
        ...base,
        target,
        targetKind: "letter",
        labels: mode !== "blind",
        hints: mode !== "blind",
        message:
          mode === "koch"
            ? `Koch · ${s.kochUnlocked} letters · key ${target}`
            : mode === "blind"
              ? "Blind board — read the shapes, not the names"
              : `Key the letter  ${target}`,
      });
      return;
    }
    if (mode === "drill") {
      const target = pick(poolFor(s.setName, s.kochUnlocked, mode));
      set({
        ...base,
        target,
        targetKind: "letter",
        status: "listen",
        message: "Listen, then key what you heard",
      });
      return;
    }
    if (mode === "transmit") {
      set({
        ...base,
        target: null,
        targetKind: "word",
        typed: "",
        message: "Type a sentence, then send it one letter at a time",
      });
      return;
    }
    if (mode === "ghost") {
      set(base);
      get().nextGhost();
      return;
    }
    if (mode === "qso") {
      set(base);
      get().startQso();
      return;
    }
    if (mode === "famous") {
      set(base);
      get().startFamous();
      return;
    }
    if (mode === "duel") {
      set({ ...base, duelP1: 0, duelP2: 0, message: "First clean letter wins the point" });
      get().startDuelRound();
      return;
    }
    if (mode === "cipher") {
      const d = dailySentence();
      const done = s.cipherDone && s.cipherDate === d.date;
      set({
        ...base,
        cipherDate: d.date,
        cipherText: d.text,
        cipherStart: performance.now(),
        cipherMisses: 0,
        typed: "",
        target: d.text,
        targetKind: "word",
        message: done ? "Today’s cipher is already copied" : "Key today’s hidden sentence",
      });
      return;
    }
    if (mode === "rhythm") {
      set({ ...base, message: "Hit the falling · and − on the line" });
      get().startRhythm();
    }
  },

  setSetName: (setName) => {
    set({ setName });
    const { mode } = get();
    if (mode === "challenge" || mode === "drill" || mode === "blind") get().setMode(mode);
  },

  toggleMute: () => set({ muted: !get().muted }),
  toggleHints: () => set({ hints: !get().hints }),
  toggleLabels: () => {
    if (get().mode === "blind") return;
    set({ labels: !get().labels });
  },
  clearDecoded: () => {
    clearSpaceTimer();
    const s = get();
    if (s.mode === "transmit" && s.target) {
      const first = nextNeeded(s.target, "").letter;
      set({
        decoded: "",
        typed: "",
        lastLetter: null,
        lastCode: "",
        confirmedLetter: null,
        path: "",
        trail: ["ROOT"],
        current: "ROOT",
        status: "idle",
        flash: null,
        message: first ? `Send  ${first}` : "Sentence ready",
      });
      return;
    }
    set({ decoded: "", lastLetter: null, lastCode: "", confirmedLetter: null });
  },

  insertSpace: () => {
    const s = get();
    if (s.status === "keying" || !s.decoded || s.decoded.endsWith(" ")) return;
    set({ decoded: s.decoded + " " });
  },

  press: (who = 1) => {
    if (who === 2) {
      set({ p2DashLatched: false });
      return;
    }
    if (get().transmitting || get().status === "listen") return;
    if (get().status === "watch" && get().ghostPhase !== "copy") return;
    clearSpaceTimer();
    if (get().current !== "ROOT" && get().status !== "keying") {
      set({
        path: "",
        trail: ["ROOT"],
        current: "ROOT",
        keyDown: true,
        status: "keying",
        confirmedLetter: null,
        dashLatched: false,
      });
      return;
    }
    set({ keyDown: true, status: "keying", dashLatched: false });
  },

  abortHold: () => {
    if (!get().keyDown) return;
    set({ keyDown: false, dashLatched: false });
  },

  latchDash: (who = 1) => {
    const s = get();
    if (s.transmitting || s.mode === "rhythm") return;
    if (who === 1) {
      if (!s.keyDown || s.dashLatched) return;
      set({ dashLatched: true });
    } else {
      if (s.p2DashLatched) return;
      set({ p2DashLatched: true });
    }
    get().addSymbol("-", who);
    if (!get().muted) dashLatchTick(false);
  },

  release: (heldMs, who = 1) => {
    if (get().transmitting) return;
    const s = get();
    const latched = who === 1 ? s.dashLatched : s.p2DashLatched;
    if (!latched) {
      const ditMax = currentTiming().ditMaxMs;
      const sym: "." | "-" = heldMs < ditMax ? "." : "-";
      get().addSymbol(sym, who);
    }
    if (who === 1) set({ keyDown: false, dashLatched: false });
    else set({ p2DashLatched: false });
  },

  walkSymbol: (sym) => {
    const st = get();
    const nextId = CHILDREN[st.current]?.[sym];
    if (!nextId) {
      const fromRoot = CHILDREN.ROOT?.[sym];
      if (fromRoot) {
        set({ path: sym, current: fromRoot, trail: walk(sym).trail });
      } else {
        set({ path: "", trail: ["ROOT"], current: "ROOT" });
      }
      return;
    }
    const path = st.path + sym;
    set({ path, current: nextId, trail: walk(path).trail });
  },

  addSymbol: (sym, who = 1) => {
    if (get().mode === "rhythm") {
      get().rhythmHit(sym, performance.now());
      return;
    }
    clearSpaceTimer();
    if (who === 1 && get().current !== "ROOT" && get().status !== "keying") {
      set({ path: "", trail: ["ROOT"], current: "ROOT", confirmedLetter: null });
    }
    const isP2 = who === 2;
    const current = isP2 ? get().p2Current : get().current;
    const path = isP2 ? get().p2Path : get().path;
    const nextId = CHILDREN[current]?.[sym];
    if (!nextId) {
      set({
        flash: "miss",
        status: "miss",
        message: "No branch that way — path reset",
        wordClean: false,
      });
      get().resetPath(who);
      if (["challenge", "drill", "koch", "blind", "qso", "cipher", "transmit", "famous"].includes(get().mode)) {
        set({ streak: 0, combo: 0 });
      }
      if (get().mode === "cipher") set({ cipherMisses: get().cipherMisses + 1 });
      return;
    }
    const nextPath = path + sym;
    const walked = walk(nextPath);
    if (isP2) {
      set({ p2Path: nextPath, p2Current: nextId, lastCode: nextPath, flash: null });
    } else {
      set({
        path: nextPath,
        current: nextId,
        trail: walked.trail,
        lastCode: nextPath,
        status: "keying",
        flash: null,
        confirmedLetter: null,
      });
    }
  },

  commit: (who = 1) => {
    const s = get();
    if (s.mode === "rhythm") return;
    const path = who === 2 ? s.p2Path : s.path;
    const current = who === 2 ? s.p2Current : s.current;
    if (!path || current === "ROOT") {
      if (who === 1) set({ status: "idle" });
      return;
    }
    const letter = current;
    const isLetter = Boolean(CODES[letter]);

    const markUsed = (ch: string) => {
      const lettersUsed = Array.from(new Set((get().lettersUsed + ch).split(""))).join("");
      set({ lettersUsed });
      if (isPangram(lettersUsed)) get().award("pangram");
    };

    if (s.mode === "simple") {
      const decoded = isLetter ? s.decoded + letter : s.decoded;
      set({
        decoded,
        lastLetter: isLetter ? letter : s.lastLetter,
        lastCode: path,
        status: "commit",
        message: isLetter ? `${letter}   ${pretty(path)}` : "Incomplete character",
        confirmedLetter: isLetter ? letter : s.confirmedLetter,
        confirmPulse: isLetter ? s.confirmPulse + 1 : s.confirmPulse,
      });
      if (isLetter) markUsed(letter);
      if (isLetter && s.listening) get().award("air");
      if (hasSos(decoded)) get().award("sos");
      get().resetPath(who);
      if (isLetter) {
        armWordSpace();
        cueReady();
      }
      persist(get());
      return;
    }

    if (s.mode === "duel") {
      if (s.duelLock) {
        get().resetPath(who);
        return;
      }
      if (letter === s.target) {
        set({ duelLock: true, flash: "correct", status: "correct", lastLetter: letter });
        if (who === 1) {
          const duelP1 = s.duelP1 + 1;
          set({ duelP1, message: `You take the point — ${duelP1} to ${s.duelP2}` });
          if (duelP1 >= 3) get().award("duel-win");
        } else {
          const duelP2 = s.duelP2 + 1;
          set({ duelP2, message: `Opponent takes the point — ${s.duelP1} to ${duelP2}` });
        }
        setTimeout(() => get().startDuelRound(), 900);
      } else {
        set({ flash: "miss", status: "miss", message: `That was ${letter}` });
      }
      get().resetPath(who);
      persist(get());
      return;
    }

    if (s.mode === "ghost") {
      if (s.ghostPhase !== "copy") {
        get().resetPath(who);
        return;
      }
      const ok = path === s.ghostCode;
      if (ok) {
        set({
          flash: "correct",
          status: "correct",
          combo: s.combo + 1,
          streak: s.streak + 1,
          bestStreak: Math.max(s.bestStreak, s.streak + 1),
          score: s.score + 40,
          message: `Matched ${letter}  ${pretty(path)}`,
          lastLetter: letter,
          confirmedLetter: letter,
          confirmPulse: s.confirmPulse + 1,
        });
        get().award("ghost");
        setTimeout(() => get().nextGhost(), 700);
      } else {
        set({
          flash: "miss",
          status: "miss",
          streak: 0,
          combo: 0,
          message: `Need ${pretty(s.ghostCode)} — you sent ${pretty(path)}`,
        });
        setTimeout(() => get().nextGhost(), 900);
      }
      get().resetPath(who);
      persist(get());
      return;
    }

    if (
      s.mode === "challenge" ||
      s.mode === "drill" ||
      s.mode === "koch" ||
      s.mode === "blind" ||
      s.mode === "qso" ||
      s.mode === "cipher" ||
      s.mode === "transmit" ||
      s.mode === "famous"
    ) {
      const spelling = s.mode === "qso" || s.mode === "cipher" || s.targetKind === "word";
      if (spelling) {
        const full =
          s.mode === "qso"
            ? QSO_STORIES.find((q) => q.id === s.qsoId)!.text
            : s.mode === "cipher"
              ? s.cipherText
              : (s.target ?? "");
        let typedNow = s.typed;
        while (full[typedNow.length] === " ") typedNow += " ";
        const need = full[typedNow.length];
        if (!isLetter || letter !== need) {
          set({
            flash: "miss",
            status: "miss",
            streak: 0,
            combo: 0,
            wordClean: false,
            typed: typedNow,
            message: `Need ${need ?? "end"} — got ${letter}`,
            cipherMisses: s.mode === "cipher" ? s.cipherMisses + 1 : s.cipherMisses,
          });
          get().resetPath(who);
          return;
        }
        const typed = typedNow + letter;
        markUsed(letter);
        const { letter: nextCh } = nextNeeded(full, typed);
        set({
          typed,
          lastLetter: letter,
          lastCode: path,
          status: "commit",
          decoded: typed,
          confirmedLetter: letter,
          confirmPulse: s.confirmPulse + 1,
        });
        cueReady();
        if (!nextCh) {
          const combo = s.combo + 1;
          const streak = s.streak + 1;
          set({
            flash: "correct",
            status: "correct",
            combo,
            streak,
            bestStreak: Math.max(s.bestStreak, streak),
            score: s.score + 80 + combo * 10,
            message: s.mode === "transmit" ? "Sent." : s.mode === "famous" ? `Copied — ${famousById(s.famousId).headline}` : "Message complete",
            typed,
          });
          if (s.wordClean) get().award("perfect-word");
          if (streak >= 20) get().award("streak20");
          if (s.mode === "cipher") {
            set({ cipherDone: true });
            get().award("daily");
          }
          if (s.mode === "famous") {
            get().award("famous");
            window.clearTimeout(famousTimer);
            famousTimer = window.setTimeout(() => {
              if (get().mode === "famous") get().startFamous(true);
            }, 1800);
          }
          if (s.mode === "qso") setTimeout(() => get().startQso(), 1200);
        } else {
          set({
            message:
              s.mode === "transmit" || s.mode === "famous"
                ? `Send  ${nextCh}`
                : typed + (full[typed.length] === " " ? " " : "") + "…",
          });
        }
        get().resetPath(who);
        persist(get());
        return;
      }

      const ok = letter === s.target;
      if (ok) {
        const combo = s.combo + 1;
        const streak = s.streak + 1;
        const bonus = path.length * 8;
        set({
          flash: "correct",
          status: "correct",
          lastLetter: letter,
          decoded: s.decoded + letter,
          score: s.score + 25 + bonus + combo * 5,
          combo,
          streak,
          bestStreak: Math.max(s.bestStreak, streak),
          message: `${letter}  ${pretty(path)}  +${25 + bonus}`,
          confirmedLetter: letter,
          confirmPulse: s.confirmPulse + 1,
        });
        markUsed(letter);
        if (hasSos(get().decoded)) get().award("sos");
        if (streak >= 20) get().award("streak20");
        cueReady();
        if (s.mode === "koch") {
          const hits = s.kochHits + 1;
          if (hits >= 6 && s.kochUnlocked < KOCH_LETTERS.length) {
            const kochUnlocked = s.kochUnlocked + 1;
            set({
              kochUnlocked,
              kochHits: 0,
              message: `Unlocked ${KOCH_LETTERS[kochUnlocked - 1]}`,
            });
            if (kochUnlocked >= KOCH_LETTERS.length) get().award("koch-grad");
          } else set({ kochHits: hits });
        }
        const pool = poolFor(get().setName, get().kochUnlocked, get().mode);
        const wordPool = WORDS[get().setName] ?? WORDS.field;
        const nextIsWord = get().mode !== "koch" && streak > 0 && streak % 5 === 0;
        setTimeout(() => {
          if (get().mode === "drill") {
            const l = pick(pool);
            set({
              target: l,
              targetKind: "letter",
              status: "listen",
              message: "Listen, then key what you heard",
              flash: null,
              confirmedLetter: null,
            });
            return;
          }
          if (nextIsWord) {
            const w = pick(wordPool);
            set({
              target: w,
              targetKind: "word",
              typed: "",
              wordClean: true,
              status: "idle",
              message: `Spell  ${w}`,
              flash: null,
              confirmedLetter: null,
            });
          } else {
            const poolNow = poolFor(get().setName, get().kochUnlocked, get().mode);
            let l = pick(poolNow);
            if (poolNow.length > 1) {
              for (let i = 0; i < 8 && l === letter; i++) l = pick(poolNow);
            }
            set({
              target: l,
              targetKind: "letter",
              status: "idle",
              message:
                get().mode === "koch"
                  ? `Koch · ${get().kochUnlocked} letters · key ${l}`
                  : get().mode === "blind"
                    ? "Key the next letter"
                    : `Key the letter  ${l}`,
              flash: null,
              confirmedLetter: null,
            });
          }
        }, 620);
      } else {
        set({
          flash: "miss",
          status: "miss",
          streak: 0,
          combo: 0,
          wordClean: false,
          lastLetter: letter,
          message: `That was ${letter} — target ${s.target}`,
        });
      }
      get().resetPath(who);
      persist(get());
      return;
    }

    set({
      decoded: isLetter ? s.decoded + letter : s.decoded,
      lastLetter: isLetter ? letter : s.lastLetter,
      status: "commit",
    });
    get().resetPath(who);
  },

  playPath: (code, letter) => {
    const { trail } = walk(code);
    set({
      path: code,
      trail,
      current: letter || trail[trail.length - 1] || "ROOT",
      lastLetter: letter || null,
      lastCode: code,
      status: "commit",
    });
  },

  queueTransmit: (text) => {
    const clean = text.toUpperCase().replace(/[^A-Z ]/g, "");
    if (!clean.trim()) return;
    const queue: TransmitItem[] = [];
    for (const ch of clean) {
      if (ch === " ") queue.push({ type: "space" });
      else if (CODES[ch]) queue.push({ type: "letter", letter: ch, code: CODES[ch] });
    }
    set({
      transmitQueue: queue,
      transmitting: true,
      decoded: "",
      message: `Transmitting “${clean.trim()}”`,
    });
  },

  finishTransmit: () =>
    set({ transmitting: false, transmitQueue: [], status: "idle", message: "Transmission complete" }),

  resetPath: (who = 1) => {
    if (who === 2) set({ p2Path: "", p2Current: "ROOT" });
    else set({ path: "", trail: ["ROOT"], current: "ROOT" });
  },

  selectNode: (id) => {
    if (id === "ROOT" || get().mode !== "simple") return;
    const code = CODES[id];
    if (!code) return;
    const { trail } = walk(code);
    set({
      path: code,
      trail,
      current: id,
      lastLetter: id,
      lastCode: code,
      status: "commit",
      message: `${id}   ${pretty(code)}`,
    });
  },

  award: (id) => {
    const { badges } = get();
    if (badges.includes(id)) return;
    const next = [...badges, id];
    set({ badges: next, badgeToast: id });
    writeSaved({ badges: next });
    setTimeout(() => {
      if (get().badgeToast === id) set({ badgeToast: null });
    }, 2800);
  },

  addSilent: (ms) => {
    const silentMs = get().silentMs + ms;
    set({ silentMs });
    if (silentMs >= 60 * 60 * 1000) get().award("silent-hour");
    writeSaved({ silentMs });
  },

  startRhythm: () => {
    const word = pick(WORDS[get().setName] ?? WORDS.field);
    const now = performance.now();
    const fall = 1600;
    let t = now + 700;
    const notes: RhythmNote[] = [];
    let id = 1;
    for (const ch of word) {
      const code = CODES[ch];
      if (!code) continue;
      let i = 0;
      for (const raw of code) {
        notes.push({
          id: id++,
          sym: raw as "." | "-",
          spawn: t,
          hitAt: t + fall,
          consumed: false,
          letterStart: i === 0,
        });
        i += 1;
        t += 420;
      }
      t += 520;
    }
    set({
      rhythmNotes: notes,
      rhythmRunning: true,
      rhythmCombo: 0,
      target: word,
      decoded: "",
      path: "",
      trail: ["ROOT"],
      current: "ROOT",
      message: `Rhythm · ${word}`,
    });
  },

  rhythmHit: (sym, now) => {
    const notes = get().rhythmNotes;
    const windowMs = 160;
    let best: RhythmNote | null = null;
    let bestDt = Infinity;
    for (const n of notes) {
      if (n.consumed) continue;
      const dt = Math.abs(n.hitAt - now);
      if (dt < bestDt) {
        bestDt = dt;
        best = n;
      }
    }
    if (!best || bestDt > windowMs) {
      set({ flash: "miss", rhythmCombo: 0 });
      return "miss";
    }
    if (best.sym !== sym) {
      set({
        rhythmNotes: notes.map((n) => (n.id === best!.id ? { ...n, consumed: true } : n)),
        flash: "miss",
        rhythmCombo: 0,
      });
      return "miss";
    }
    const combo = get().rhythmCombo + 1;
    const nextNotes = notes.map((n) => (n.id === best!.id ? { ...n, consumed: true } : n));
    if (best.letterStart) get().resetPath();
    get().walkSymbol(best.sym);
    set({
      rhythmNotes: nextNotes,
      rhythmCombo: combo,
      flash: "correct",
      score: get().score + 8 + combo,
    });
    if (combo >= 10) get().award("rhythm");
    if (nextNotes.every((n) => n.consumed)) {
      setTimeout(() => {
        if (get().mode === "rhythm") get().startRhythm();
      }, 800);
    }
    persist(get());
    return "hit";
  },

  rhythmMissNote: (id) => {
    set({
      rhythmNotes: get().rhythmNotes.map((n) => (n.id === id ? { ...n, consumed: true } : n)),
      rhythmCombo: 0,
      flash: "miss",
    });
  },

  nextGhost: () => {
    const pool = poolFor(get().setName, get().kochUnlocked, "challenge");
    const letter = pick(pool);
    const code = CODES[letter]!;
    set({
      mode: "ghost",
      ghostCode: code,
      ghostPhase: "watch",
      ghostRound: get().ghostRound + 1,
      status: "watch",
      target: letter,
      path: "",
      trail: ["ROOT"],
      current: "ROOT",
      flash: null,
      confirmedLetter: null,
      message: "Watch the path — then copy it",
    });
  },

  ghostReady: () => {
    const s = get();
    if (s.mode !== "ghost" || s.ghostPhase === "copy") return;
    const keeping = s.status === "keying" || (s.path.length > 0 && s.status !== "watch");
    set({
      ghostPhase: "copy",
      status: keeping ? s.status : "idle",
      ...(keeping
        ? {}
        : { path: "", trail: ["ROOT"] as string[], current: "ROOT" }),
      message: "Your turn — copy the path",
    });
  },

  startQso: (id) => {
    const story = id ? QSO_STORIES.find((q) => q.id === id)! : pick(QSO_STORIES);
    set({
      mode: "qso",
      qsoId: story.id,
      typed: "",
      decoded: "",
      target: story.text,
      targetKind: "word",
      status: "idle",
      path: "",
      trail: ["ROOT"],
      current: "ROOT",
      wordClean: true,
      message: `${story.title} — copy the traffic`,
    });
  },

  startFamous: (advance = false) => {
    window.clearTimeout(famousTimer);
    famousTimer = 0;
    const s = get();
    const signal = advance ? nextFamous(s.famousId) : famousById(s.famousId);
    const { letter: first } = nextNeeded(signal.send, "");
    set({
      mode: "famous",
      famousId: signal.id,
      famousRecent: [signal.id, ...s.famousRecent.filter((id) => id !== signal.id)].slice(0, 7),
      target: signal.send,
      targetKind: "word",
      typed: "",
      decoded: "",
      status: "idle",
      flash: null,
      path: "",
      trail: ["ROOT"],
      current: "ROOT",
      wordClean: true,
      confirmedLetter: null,
      message: first ? `Send  ${first}  —  ${signal.title}` : signal.headline,
    });
  },

  startDuelRound: () => {
    const pool = poolFor(get().setName, get().kochUnlocked, "challenge");
    const target = pick(pool);
    const delay = 1100 + (CODES[target]?.length ?? 1) * 280 + Math.random() * 400;
    set({
      target,
      targetKind: "letter",
      duelLock: false,
      cpuAt: get().duelVs === "cpu" ? performance.now() + delay : 0,
      path: "",
      trail: ["ROOT"],
      current: "ROOT",
      p2Path: "",
      p2Current: "ROOT",
      status: "idle",
      flash: null,
      message: `Duel · key ${target}`,
    });
  },

  cpuScore: () => {
    const s = get();
    if (s.mode !== "duel" || s.duelLock || s.duelVs !== "cpu") return;
    set({
      duelLock: true,
      duelP2: s.duelP2 + 1,
      flash: "miss",
      message: `Station two takes it — ${s.duelP1} to ${s.duelP2 + 1}`,
    });
    const code = CODES[s.target ?? "E"] ?? ".";
    get().playPath(code, s.target);
    setTimeout(() => get().startDuelRound(), 900);
  },

  setDuelVs: (vs) => {
    set({ duelVs: vs, duelP1: 0, duelP2: 0 });
    get().startDuelRound();
  },

  startListen: () => {
    if (get().listening) return;
    if (get().mode !== "simple") get().setMode("simple");
    set({
      listening: true,
      listenError: null,
      listenLevel: 0,
      airTone: false,
      gamesOpen: false,
      menuOpen: false,
      settingsOpen: false,
      message: "Listening for a nearby key",
    });
  },

  stopListen: () => {
    set({
      listening: false,
      listenLevel: 0,
      airTone: false,
      message:
        get().mode === "simple" ? "Tap or hold the key. Short = ·    long = −" : get().message,
    });
  },

  toggleListen: () => {
    if (get().listening) get().stopListen();
    else get().startListen();
  },

  setListenMeter: (listenLevel, airTone) => set({ listenLevel, airTone }),

  failListen: (message) =>
    set({
      listening: false,
      listenLevel: 0,
      airTone: false,
      listenError: message,
      message,
    }),
}));
