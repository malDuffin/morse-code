import { LETTERS, pick } from "./data";

export type QsoStory = {
  id: string;
  title: string;
  blurb: string;
  text: string;
};

export const QSO_STORIES: QsoStory[] = [
  {
    id: "distress",
    title: "Distress",
    blurb: "A ship is calling. Copy the traffic before it fades.",
    text: "SOS SOS MAYDAY ENGINE FAIL NEED AID",
  },
  {
    id: "weather",
    title: "Weather",
    blurb: "Coast station, gale warning.",
    text: "STORM WEST WIND GALE FOG AT DAWN",
  },
  {
    id: "intercept",
    title: "Intercept",
    blurb: "A short cipher from the dock.",
    text: "AGENT MEET AT DOCK AFTER DUSK",
  },
  {
    id: "qso",
    title: "QSO",
    blurb: "A calling station wants a reply.",
    text: "CQ CQ DE RADIO K",
  },
];

export type FamousSignal = {
  id: string;
  title: string;
  date: string;
  headline: string;
  send: string;
  motif: string;
  from: string;
  blurb: string;
};

export const FAMOUS_SIGNALS: FamousSignal[] = [
  {
    id: "wrought",
    title: "First telegraph",
    date: "24 May 1844",
    headline: "WHAT HATH GOD WROUGHT",
    send: "WHAT HATH GOD WROUGHT",
    motif: "",
    from: "Samuel Morse, U.S. Capitol → Alfred Vail, Baltimore",
    blurb: "The inaugural long-distance electric telegraph. A biblical line from Washington to Baltimore — and the start of telecommunications.",
  },
  {
    id: "marconi",
    title: "Across the Atlantic",
    date: "12 December 1901",
    headline: "S",
    send: "SSS",
    motif: "···",
    from: "Poldhu, Cornwall → Signal Hill, Newfoundland",
    blurb: "Marconi listened for the letter S over 2,100 miles of ocean. Three dots, three times: the first transatlantic wireless signal, proving radio could travel beyond the horizon.",
  },
  {
    id: "rats",
    title: "First wireless hack",
    date: "June 1903",
    headline: "RATS",
    send: "RATS",
    motif: "",
    from: "Nevil Maskelyne, Royal Institution, London",
    blurb: "During Marconi’s live demo, magician Nevil Maskelyne hijacked the frequency: “Rats, rats, rats,” then mocking limericks. The first public wireless hack — privacy was never guaranteed.",
  },
  {
    id: "titanic",
    title: "Titanic distress",
    date: "15 April 1912",
    headline: "CQD CQD SOS DE MGY",
    send: "CQD CQD SOS DE MGY",
    motif: "··· ——— ···",
    from: "Jack Phillips & Harold Bride, RMS Titanic",
    blurb: "Old Marconi CQD mixed with the new SOS. The calls helped save 705 lives and made SOS the universal maritime distress signal.",
  },
  {
    id: "pearl",
    title: "Pearl Harbor",
    date: "7 December 1941",
    headline: "TORA TORA TORA",
    send: "TORA TORA TORA",
    motif: "",
    from: "Cdr Mitsuo Fuchida · RAdm Patrick Bellinger, Oahu",
    blurb: "Fuchida’s TORA TORA TORA (“tiger”) meant complete surprise. From Oahu, Bellinger sent AIR RAID ON PEARL HARBOR X THIS IS NOT DRILL. America entered the war.",
  },
  {
    id: "victory",
    title: "V for Victory",
    date: "1941–1945",
    headline: "V",
    send: "V",
    motif: "··· −",
    from: "BBC, occupied Europe",
    blurb: "Beethoven’s Fifth — short-short-short-long — is the letter V. The BBC beamed it as an acoustic resistance motif against Axis occupation.",
  },
  {
    id: "overlord",
    title: "D-Day go",
    date: "5 June 1944",
    headline: "HALCYON PLUS FIVE",
    send: "HALCYON PLUS FIVE FINALLY AND DEFINITELY CONFIRMED",
    motif: "",
    from: "Allied high command",
    blurb: "Weather broke over the Channel. This order was the irreversible green light for Operation Overlord — the Normandy landings at dawn on 6 June.",
  },
  {
    id: "torture",
    title: "Blink code",
    date: "May 1966",
    headline: "TORTURE",
    send: "TORTURE",
    motif: "",
    from: "Cdr Jeremiah Denton, POW",
    blurb: "On a North Vietnamese propaganda broadcast, Denton blinked T-O-R-T-U-R-E with his eyelids. First covert confirmation that American POWs were being tortured.",
  },
  {
    id: "jpl",
    title: "Morse on Mars",
    date: "2012–present",
    headline: "JPL",
    send: "JPL",
    motif: "·−−−  ·−−·  ·−··",
    from: "Curiosity & Perseverance, Jet Propulsion Laboratory",
    blurb: "JPL is cut into the rover wheel cleats. Each drive prints Jet Propulsion Laboratory into Martian dust — a tribute, and a visual mark for wheel slip.",
  },
  {
    id: "last-cry",
    title: "Last cry",
    date: "1997 / 1999",
    headline: "ALL USERS WE SHALL MISS YOU",
    send: "ALL USERS WE SHALL MISS YOU",
    motif: "",
    from: "French Navy · U.S. Coast Guard",
    blurb: "French Navy, 1997: “This is our last cry before our eternal silence.” U.S. Coast Guard, 1999, signed off with WHAT HATH GOD WROUGHT. Morse left commercial shipping; satellite GMDSS took over.",
  },
];

const FAMOUS_RECENT = 7;

export function famousById(id: string) {
  return FAMOUS_SIGNALS.find((s) => s.id === id) ?? FAMOUS_SIGNALS[0]!;
}

export function famousOrdinal(id: string) {
  const i = FAMOUS_SIGNALS.findIndex((s) => s.id === id);
  return { n: (i < 0 ? 0 : i) + 1, of: FAMOUS_SIGNALS.length };
}

/** Next historic signal in list order, wrapping around. Empty id starts at the first. */
export function nextFamous(currentId: string): FamousSignal {
  const i = FAMOUS_SIGNALS.findIndex((s) => s.id === currentId);
  return FAMOUS_SIGNALS[i < 0 ? 0 : (i + 1) % FAMOUS_SIGNALS.length]!;
}

/** Random historic signal, never one of the last seven dealt. */
export function pickFamous(recent: readonly string[]): FamousSignal {
  const blocked = new Set(recent.slice(0, FAMOUS_RECENT));
  const pool = FAMOUS_SIGNALS.filter((s) => !blocked.has(s.id));
  return pick(pool.length ? pool : FAMOUS_SIGNALS);
}

export const DAILY_SENTENCES = [
  "THE QUICK BROWN FOX JUMPS",
  "HIDDEN IN PLAIN SIGHT",
  "SIGNAL MIRROR AT DUSK",
  "KEEP THE KEY STEADY",
  "WAVES CARRY THE WORD",
  "GOLD TRACE ON BLACK",
  "LISTEN THEN SEND BACK",
  "A QUIET NIGHT WATCH",
  "CODE IS A LIVING MAP",
  "DASH THEN DOT THEN WAIT",
  "STARS OVER THE AERIAL",
  "TRAIN THE EAR NOT THE EYE",
  "SHORT PRESS LONG HOLD",
  "VOICE OF THE SPARK GAP",
  "NORTH BEARING ON GLASS",
];

export function utcDateKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

export function dailySentence(d = new Date()) {
  const key = utcDateKey(d);
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const idx = Math.abs(h) % DAILY_SENTENCES.length;
  return { date: key, text: DAILY_SENTENCES[idx]! };
}

export type BadgeId =
  | "sos"
  | "pangram"
  | "streak20"
  | "perfect-word"
  | "silent-hour"
  | "koch-grad"
  | "daily"
  | "duel-win"
  | "ghost"
  | "rhythm"
  | "air"
  | "famous";

export const BADGE_DEFS: { id: BadgeId; label: string; hint: string }[] = [
  { id: "sos", label: "First SOS", hint: "Key SOS on the board" },
  { id: "pangram", label: "Full alphabet", hint: "Use every letter A–Z" },
  { id: "streak20", label: "Twenty streak", hint: "Twenty correct in a row" },
  { id: "perfect-word", label: "Clean word", hint: "Spell a whole word with no misses" },
  { id: "silent-hour", label: "Silent hour", hint: "Practice muted for 60 minutes" },
  { id: "koch-grad", label: "Koch graduate", hint: "Unlock the full alphabet" },
  { id: "daily", label: "Daily cipher", hint: "Finish today’s hidden sentence" },
  { id: "duel-win", label: "Duel won", hint: "Win a bout" },
  { id: "ghost", label: "Ghost copy", hint: "Reproduce a path perfectly" },
  { id: "rhythm", label: "On the beat", hint: "Ten rhythm hits in a row" },
  { id: "air", label: "Air copy", hint: "Decode a letter from a nearby key" },
  { id: "famous", label: "Famous copy", hint: "Recreate a historic Morse signal" },
];

export function isPangram(used: string) {
  const set = new Set(used.toUpperCase().replace(/[^A-Z]/g, ""));
  return LETTERS.every((l) => set.has(l));
}

export function hasSos(tape: string) {
  return tape.replace(/\s+/g, "").includes("SOS");
}
