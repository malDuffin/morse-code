export type Shape = "circle" | "hrect" | "vrect" | "square" | "antenna";

export const CODES: Record<string, string> = {
  E: ".",
  I: "..",
  S: "...",
  H: "....",
  V: "...-",
  U: "..-",
  F: "..-.",
  A: ".-",
  R: ".-.",
  L: ".-..",
  W: ".--",
  P: ".--.",
  J: ".---",
  T: "-",
  N: "-.",
  D: "-..",
  B: "-...",
  X: "-..-",
  K: "-.-",
  C: "-.-.",
  Y: "-.--",
  M: "--",
  G: "--.",
  Z: "--..",
  Q: "--.-",
  O: "---",
};

export const LETTERS = Object.keys(CODES);

/** Koch method, letters that exist on this board only. */
export const KOCH_LETTERS = [
  "K",
  "M",
  "R",
  "S",
  "U",
  "A",
  "P",
  "T",
  "L",
  "O",
  "W",
  "I",
  "N",
  "J",
  "E",
  "F",
  "Y",
  "V",
  "G",
  "H",
  "D",
  "B",
  "X",
  "C",
  "Z",
  "Q",
] as const;

export const LEARNER_SETS: Record<string, string[]> = {
  spark: ["E", "T"],
  pulse: ["E", "T", "A", "N", "I", "M"],
  wave: ["E", "T", "A", "N", "I", "M", "S", "O", "D", "R"],
  field: LETTERS,
};

export const WORDS: Record<string, string[]> = {
  spark: ["ET", "TEE", "EAT"],
  pulse: ["TEAM", "MINE", "TIME", "NEAT", "AMEN", "ITEM"],
  wave: ["SEND", "RADIO", "MORSE", "TRAIN", "STONE", "DREAM", "OCEAN"],
  field: [
    "SOS",
    "HELLO",
    "WORLD",
    "GLASS",
    "SIGNAL",
    "CIPHER",
    "QUARTZ",
    "VOYAGE",
    "WIZARD",
    "COMPLEX",
    "KEY",
    "DASH",
  ],
};

/** Shared columns so dashes sit on a true plumb line under their parent. */
const COL = {
  o: 0.118,
  m: 0.248,
  t: 0.378,
  root: 0.5,
  e: 0.618,
  i: 0.742,
  s: 0.822,
  h: 0.888,
  v: 0.86,
} as const;

const ROW = {
  ant: 0.102,
  spine: 0.188,
  g: 0.318,
  z: 0.438,
  mid: 0.55,
  /** C hangs off K, above the X–D dash so it is not a false junction. */
  c: 0.616,
  low: 0.682,
  bot: 0.812,
} as const;

function n(nx: number, ny: number): [number, number] {
  return [(nx - 0.5) * 3.52, (0.48 - ny) * 4.72];
}

export type MorseNode = {
  id: string;
  letter: string | null;
  shape: Shape;
  pos: [number, number];
  code: string;
};

export const NODES: Record<string, MorseNode> = {
  ROOT: { id: "ROOT", letter: null, shape: "antenna", pos: n(COL.root, ROW.ant), code: "" },
  O: { id: "O", letter: "O", shape: "vrect", pos: n(COL.o, ROW.spine), code: "---" },
  M: { id: "M", letter: "M", shape: "vrect", pos: n(COL.m, ROW.spine), code: "--" },
  T: { id: "T", letter: "T", shape: "vrect", pos: n(COL.t, ROW.spine), code: "-" },
  E: { id: "E", letter: "E", shape: "circle", pos: n(COL.e, ROW.spine), code: "." },
  I: { id: "I", letter: "I", shape: "circle", pos: n(COL.i, ROW.spine), code: ".." },
  S: { id: "S", letter: "S", shape: "circle", pos: n(COL.s, ROW.spine), code: "..." },
  H: { id: "H", letter: "H", shape: "circle", pos: n(COL.h, ROW.spine), code: "...." },
  Q: { id: "Q", letter: "Q", shape: "vrect", pos: n(COL.o, ROW.g), code: "--.-" },
  G: { id: "G", letter: "G", shape: "circle", pos: n(COL.m, ROW.g), code: "--." },
  U: { id: "U", letter: "U", shape: "vrect", pos: n(COL.i, ROW.g), code: "..-" },
  V: { id: "V", letter: "V", shape: "vrect", pos: n(COL.v, ROW.g), code: "...-" },
  Z: { id: "Z", letter: "Z", shape: "circle", pos: n(COL.m, ROW.z), code: "--.." },
  F: { id: "F", letter: "F", shape: "circle", pos: n(COL.i, ROW.z), code: "..-." },
  Y: { id: "Y", letter: "Y", shape: "vrect", pos: n(COL.o, ROW.mid), code: "-.--" },
  K: { id: "K", letter: "K", shape: "vrect", pos: n(COL.m, ROW.mid), code: "-.-" },
  N: { id: "N", letter: "N", shape: "circle", pos: n(COL.t, ROW.mid), code: "-." },
  A: { id: "A", letter: "A", shape: "vrect", pos: n(COL.e, ROW.mid), code: ".-" },
  R: { id: "R", letter: "R", shape: "circle", pos: n(COL.i, ROW.mid), code: ".-." },
  L: { id: "L", letter: "L", shape: "circle", pos: n(COL.s, ROW.mid), code: ".-.." },
  C: { id: "C", letter: "C", shape: "circle", pos: n(COL.m, ROW.c), code: "-.-." },
  X: { id: "X", letter: "X", shape: "vrect", pos: n(COL.o, ROW.low), code: "-..-" },
  D: { id: "D", letter: "D", shape: "circle", pos: n(COL.t, ROW.low), code: "-.." },
  W: { id: "W", letter: "W", shape: "vrect", pos: n(COL.e, ROW.low), code: ".--" },
  P: { id: "P", letter: "P", shape: "circle", pos: n(COL.i, ROW.low), code: ".--." },
  B: { id: "B", letter: "B", shape: "circle", pos: n(COL.t, ROW.bot), code: "-..." },
  J: { id: "J", letter: "J", shape: "vrect", pos: n(COL.e, ROW.bot), code: ".---" },
};

export const CHILDREN: Record<string, Partial<Record<string, string>>> = {
  ROOT: { ".": "E", "-": "T" },
  E: { ".": "I", "-": "A" },
  I: { ".": "S", "-": "U" },
  S: { ".": "H", "-": "V" },
  U: { ".": "F" },
  A: { ".": "R", "-": "W" },
  R: { ".": "L" },
  W: { ".": "P", "-": "J" },
  T: { ".": "N", "-": "M" },
  N: { ".": "D", "-": "K" },
  D: { ".": "B", "-": "X" },
  K: { ".": "C", "-": "Y" },
  M: { ".": "G", "-": "O" },
  G: { ".": "Z", "-": "Q" },
};

export function walk(code: string) {
  let node = "ROOT";
  const trail = ["ROOT"];
  for (const sym of code) {
    const next = CHILDREN[node]?.[sym];
    if (!next) return { node: null as string | null, trail, valid: false };
    node = next;
    trail.push(node);
  }
  return { node, trail, valid: true };
}

/** Recover the 0–1 layout used when placing a node. */
export function uvOf(pos: [number, number]): [number, number] {
  return [pos[0] / 3.52 + 0.5, 0.48 - pos[1] / 4.72];
}

export function nextBranches(id: string) {
  const c = CHILDREN[id] ?? {};
  return { dot: c["."] ?? null, dash: c["-"] ?? null };
}

/** Current node plus every letter still reachable by continuing to key. */
export function reachableFrom(id: string): Set<string> {
  const out = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const n = stack.pop()!;
    if (out.has(n)) continue;
    out.add(n);
    const c = CHILDREN[n];
    if (c?.["."]) stack.push(c["."]);
    if (c?.["-"]) stack.push(c["-"]);
  }
  return out;
}

export const TRACES: [string, string][] = [
  ["O", "M"],
  ["M", "T"],
  ["T", "ROOT"],
  ["ROOT", "E"],
  ["E", "I"],
  ["I", "S"],
  ["S", "H"],
  ["M", "G"],
  ["G", "Z"],
  ["G", "Q"],
  ["T", "N"],
  ["N", "K"],
  ["K", "Y"],
  ["K", "C"],
  ["N", "D"],
  ["D", "X"],
  ["D", "B"],
  ["E", "A"],
  ["A", "R"],
  ["R", "L"],
  ["A", "W"],
  ["W", "P"],
  ["W", "J"],
  ["I", "U"],
  ["U", "F"],
  ["S", "V"],
];

export const CARD = {
  width: 4.05,
  height: 5.45,
  depth: 0.16,
  radius: 0.16,
};

/** Next letter still to key, skipping spaces already implied by the typed cursor. */
export function nextNeeded(text: string, typed: string): { index: number; letter: string } {
  let i = typed.length;
  while (text[i] === " ") i += 1;
  return { index: i, letter: text[i] ?? "" };
}

export function pretty(code: string) {
  return code.replaceAll(".", "·").replaceAll("-", "−");
}

export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}
