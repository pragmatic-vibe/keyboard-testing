/**
 * Declarative keyboard layout schema.
 *
 * Every layout is built from small, reusable key cells (code + Win/Mac legends
 * + width/tone) and positioned in keyboard units ("u"). Adding a new form
 * factor only requires composing the primitives below — the renderer never
 * needs to know anything about specific layouts.
 */

export type Standard = "ansi" | "iso" | "jis";
export type LayoutId =
  | "full"
  | "compact1800"
  | "tkl"
  | "compact75"
  | "compact65"
  | "compact60"
  | "macbook";
export type LegendMode = "win" | "mac" | "blank";
export type KeyTone = "alpha" | "mod" | "accent";
export type KeyShape = "rect" | "iso-enter";
export type KeyIcon = "fingerprint";

export interface KeyLegends {
  /** Primary legend printed on Windows keycaps. */
  win: string;
  /** Primary legend printed on macOS keycaps. */
  mac: string;
  /** Optional smaller secondary legend for Windows. */
  winSub?: string;
  /** Optional smaller secondary legend for macOS. */
  macSub?: string;
  /** Shifted symbol printed in the top-left corner (Windows legends). */
  shift?: string;
  /** Shifted symbol override for macOS legends. */
  macShift?: string;
}

export type KeyCell = KeyLegends & {
  code: string;
  /** Width in keyboard units. Defaults to 1u. */
  w?: number;
  /** Height in keyboard units. Defaults to 1u. */
  h?: number;
  tone?: KeyTone;
  shape?: KeyShape;
  icon?: KeyIcon;
  /** OS-level key that browsers cannot reliably dispatch (e.g. Touch ID). */
  reserved?: boolean;
};

export interface KeyDef extends KeyLegends {
  code: string;
  /** Top-left position in keyboard units. */
  x: number;
  y: number;
  /** Dimensions in keyboard units. */
  w: number;
  h: number;
  tone: KeyTone;
  shape: KeyShape;
  icon?: KeyIcon;
  reserved?: boolean;
}

export interface KeyboardLayout {
  id: LayoutId;
  standard: Standard | "apple";
  width: number;
  height: number;
  keys: KeyDef[];
}

export interface LayoutOption {
  id: LayoutId;
  percent: string;
  name: string;
  blurb: string;
}

export const LAYOUT_OPTIONS: readonly LayoutOption[] = [
  {
    id: "full",
    percent: "100%",
    name: "Full-Size",
    blurb: "Numpad, nav cluster & F-row",
  },
  {
    id: "compact1800",
    percent: "96%",
    name: "1800 Compact",
    blurb: "Full-size footprint, zero gaps",
  },
  {
    id: "tkl",
    percent: "80%",
    name: "TKL Tenkeyless",
    blurb: "No numpad, full nav cluster",
  },
  {
    id: "compact75",
    percent: "75%",
    name: "Compact",
    blurb: "F-row & nav column, 84 keys",
  },
  {
    id: "compact65",
    percent: "65%",
    name: "Compact",
    blurb: "Dedicated arrows & right column",
  },
  {
    id: "compact60",
    percent: "60%",
    name: "Compact",
    blurb: "Alphanumerics + modifiers only",
  },
  {
    id: "macbook",
    percent: "Apple",
    name: "MacBook / Magic Keyboard",
    blurb: "Touch ID, fn row & half-height arrows",
  },
];

export const STANDARD_OPTIONS: readonly {
  value: Standard;
  label: string;
  region: string;
  description: string;
}[] = [
  {
    value: "ansi",
    label: "ANSI",
    region: "US",
    description: "Horizontal Enter, long left Shift, \\ above Enter",
  },
  {
    value: "iso",
    label: "ISO",
    region: "UK / EU",
    description: "L-shaped Enter, short left Shift + < > | key",
  },
  {
    value: "jis",
    label: "JIS",
    region: "Japan",
    description: "L-shaped Enter, short Space + 無変換 / 変換 / かな",
  },
];

export const STANDARD_LABELS: Record<Standard, string> = {
  ansi: "ANSI · US",
  iso: "ISO · UK / EU",
  jis: "JIS · Japanese",
};

export function getLayoutOption(id: LayoutId): LayoutOption {
  return LAYOUT_OPTIONS.find((option) => option.id === id) ?? LAYOUT_OPTIONS[0];
}

export function normalizeStandard(id: LayoutId, standard: Standard): Standard {
  return id === "macbook" ? "ansi" : standard;
}

export function getLayoutKeyCount(id: LayoutId, standard: Standard): number {
  return buildLayout(id, standard).keys.length;
}

export function getSelectLabel(id: LayoutId, standard: Standard): string {
  const option = getLayoutOption(id);
  const count = getLayoutKeyCount(id, standard);
  const name =
    id === "macbook" ? "MacBook / Magic Keyboard" : `${option.percent} ${option.name}`;
  return `${name} — ${count} keys`;
}

/* -------------------------------------------------------------------------- */
/*                               Legend helpers                               */
/* -------------------------------------------------------------------------- */

type CellOptions = Partial<Omit<KeyCell, "code" | "win" | "mac" | "tone" | "shift" | "macShift">> & {
  mac?: string;
  shift?: string;
  macShift?: string;
};

function cell(
  code: string,
  win: string,
  tone: KeyTone,
  options: CellOptions = {},
): KeyCell {
  const { mac, ...rest } = options;
  return {
    code,
    win,
    mac: mac ?? win,
    tone,
    ...rest,
  };
}

const alpha = (code: string, win: string, options: CellOptions = {}) =>
  cell(code, win, "alpha", options);
const mod = (code: string, win: string, options: CellOptions = {}) =>
  cell(code, win, "mod", options);
const accent = (code: string, win: string, options: CellOptions = {}) =>
  cell(code, win, "accent", options);

function letterCells(letters: string, prefix = "Key"): KeyCell[] {
  return Array.from(letters, (letter) => alpha(`${prefix}${letter}`, letter));
}

/* -------------------------------------------------------------------------- */
/*                             Shared key primitives                          */
/* -------------------------------------------------------------------------- */

const ESC = accent("Escape", "Esc", { mac: "esc" });
const F_KEYS: KeyCell[] = Array.from({ length: 12 }, (_, index) =>
  mod(`F${index + 1}`, `F${index + 1}`),
);
/** Classic exploded F-row spacing (Esc, then F1–F4 / F5–F8 / F9–F12). */
const F_ROW_X = [2, 3, 4, 5, 6.5, 7.5, 8.5, 9.5, 11, 12, 13, 14];

const DIGIT_CELLS: KeyCell[] = [
  alpha("Digit1", "1", { shift: "!" }),
  alpha("Digit2", "2", { shift: "@" }),
  alpha("Digit3", "3", { shift: "#" }),
  alpha("Digit4", "4", { shift: "$" }),
  alpha("Digit5", "5", { shift: "%" }),
  alpha("Digit6", "6", { shift: "^" }),
  alpha("Digit7", "7", { shift: "&" }),
  alpha("Digit8", "8", { shift: "*" }),
  alpha("Digit9", "9", { shift: "(" }),
  alpha("Digit0", "0", { shift: ")" }),
  alpha("Minus", "-", { shift: "_" }),
  alpha("Equal", "=", { shift: "+" }),
];

const Q_ROW = letterCells("QWERTYUIOP");
const A_ROW = letterCells("ASDFGHJKL");
const Z_ROW = letterCells("ZXCVBNM");

const BRACKET_LEFT = alpha("BracketLeft", "[", { shift: "{" });
const BRACKET_RIGHT = alpha("BracketRight", "]", { shift: "}" });
const SEMICOLON = alpha("Semicolon", ";", { shift: ":" });
const QUOTE = alpha("Quote", "'", { shift: '"' });
const COMMA = alpha("Comma", ",", { shift: "<" });
const PERIOD = alpha("Period", ".", { shift: ">" });
const SLASH = alpha("Slash", "/", { shift: "?" });

const BACKSPACE = mod("Backspace", "Backspace", { mac: "delete", w: 2 });

const TAB = mod("Tab", "Tab", { w: 1.5 });
const CAPS = mod("CapsLock", "Caps", { w: 1.75 });

/** ISO extra key next to the short left Shift: `< > |`. */
const ISO_INTL_BACKSLASH = alpha("IntlBackslash", "<>", { shift: "|" });
/** ISO key left of Enter (`# ~` on a UK board). */
const ISO_HASH = alpha("Backslash", "#", { shift: "~" });
/** JIS ¥ key in the number row. */
const JIS_YEN = alpha("IntlYen", "¥", { shift: "|" });
/** JIS ろ key next to the short right Shift. */
const JIS_RO = alpha("IntlRo", "ろ", { shift: "_" });
/** JIS home-row key left of Enter. */
const JIS_HOME_EXTRA = alpha("Backslash", "]", {
  shift: "}",
  mac: "]",
  macShift: "}",
});

const LANG_MUHENKAN = mod("NonConvert", "無変換", { mac: "英数" });
const LANG_HENKAN = mod("Convert", "変換", { mac: "変換" });
const LANG_KANA = mod("KanaMode", "かな", { mac: "かな" });

const NAV_TOP = [
  mod("PrintScreen", "PrtSc"),
  mod("ScrollLock", "ScrLk"),
  mod("Pause", "Pause"),
];
const NAV_ROW_1 = [
  mod("Insert", "Ins"),
  mod("Home", "Home"),
  mod("PageUp", "PgUp"),
];
const NAV_ROW_2 = [
  mod("Delete", "Del"),
  mod("End", "End"),
  mod("PageDown", "PgDn"),
];
const DEL_TOP = mod("Delete", "Del");
const PGUP_TOP = mod("PageUp", "PgUp");
const PGDN_TOP = mod("PageDown", "PgDn");
const HOME_RIGHT = mod("Home", "Home");
const END_RIGHT = mod("End", "End");

const ARROW_UP = mod("ArrowUp", "↑");
const ARROW_DOWN = mod("ArrowDown", "↓");
const ARROW_LEFT = mod("ArrowLeft", "←");
const ARROW_RIGHT = mod("ArrowRight", "→");

/* -------------------------------------------------------------------------- */
/*                                Row builders                                */
/* -------------------------------------------------------------------------- */

/** Turn a row of cells into absolutely positioned key definitions. */
function placeRow(cells: KeyCell[], x: number, y: number): KeyDef[] {
  let cursor = x;
  return cells.map((cell) => {
    const {
      gapBefore = 0,
      w = 1,
      h = 1,
      tone = "alpha",
      shape = "rect",
      icon,
      reserved,
      ...legends
    } = cell as KeyCell & { gapBefore?: number };
    cursor += gapBefore;
    const key: KeyDef = {
      ...legends,
      code: cell.code,
      x: round(cursor),
      y: round(y),
      w,
      h,
      tone,
      shape,
      ...(icon ? { icon } : {}),
      ...(reserved ? { reserved } : {}),
    };
    cursor += w;
    return key;
  });
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function placeIsoEnter(x: number, y: number): KeyDef {
  return {
    code: "Enter",
    win: "Enter",
    mac: "return",
    x,
    y,
    w: 1.5,
    h: 2,
    tone: "accent",
    shape: "iso-enter",
  };
}

/** Exploded F-row shared by 100%, 96% and TKL. */
function classicFunctionRow(y: number): KeyDef[] {
  const keys: KeyDef[] = [...placeRow([ESC], 0, y)];
  F_KEYS.forEach((cell, index) => {
    keys.push(...placeRow([cell], F_ROW_X[index], y));
  });
  return keys;
}

/** Number row (row 1 of the main block, 15u wide). */
function numberRowCells(standard: Standard): KeyCell[] {
  if (standard === "jis") {
    return [
      alpha("Backquote", "半/全"),
      ...DIGIT_CELLS.slice(0, 10),
      alpha("Minus", "-", { shift: "_" }),
      alpha("Equal", "^", { shift: "~" }),
      JIS_YEN,
      mod("Backspace", "⌫", { mac: "⌫", winSub: "Bksp", macSub: "Bksp" }),
    ];
  }
  return [alpha("Backquote", "`", { shift: "~" }), ...DIGIT_CELLS, BACKSPACE];
}

/** QWERTY row. ISO & JIS omit the 1.5u backslash key to make room for L-Enter. */
function qwertyRowCells(standard: Standard): KeyCell[] {
  if (standard === "ansi") {
    return [
      TAB,
      ...Q_ROW,
      BRACKET_LEFT,
      BRACKET_RIGHT,
      alpha("Backslash", "\\", { shift: "|", w: 1.5 }),
    ];
  }
  if (standard === "iso") {
    return [TAB, ...Q_ROW, BRACKET_LEFT, BRACKET_RIGHT];
  }
  return [
    TAB,
    ...Q_ROW,
    alpha("BracketLeft", "@", { shift: "`" }),
    alpha("BracketRight", "[", { shift: "{" }),
  ];
}

/**
 * Home row. ANSI ends with a 2.25u horizontal Enter. ISO & JIS end 0.25u shy
 * of the 15u edge, leaving space for the lower leg of the L-shaped Enter.
 */
function homeRowCells(standard: Standard): KeyCell[] {
  if (standard === "ansi") {
    return [
      CAPS,
      ...A_ROW,
      SEMICOLON,
      QUOTE,
      accent("Enter", "Enter", { mac: "return", w: 2.25 }),
    ];
  }
  if (standard === "iso") {
    return [CAPS, ...A_ROW, SEMICOLON, QUOTE, ISO_HASH];
  }
  return [
    CAPS,
    ...A_ROW,
    alpha("Semicolon", ";", { shift: "+", mac: ";" }),
    alpha("Quote", ":", { shift: "*", mac: ":" }),
    JIS_HOME_EXTRA,
  ];
}

/**
 * Bottom alpha row (ZXCV…). `targetWidth` is the space reserved for the row
 * before compact Up / End keys. Shift widths flex so the row always lands on
 * the target width.
 */
function zxcvRowCells(standard: Standard, targetWidth: number): KeyCell[] {
  const fixedWidth = standard === "ansi" ? 10 : 11;
  const shiftBudget = targetWidth - fixedWidth;
  let leftShiftWidth: number;
  let rightShiftWidth: number;

  if (standard === "ansi") {
    leftShiftWidth = targetWidth === 13 ? 1.75 : 2.25;
    rightShiftWidth = shiftBudget - leftShiftWidth;
  } else if (standard === "iso") {
    leftShiftWidth = 1.25;
    rightShiftWidth = shiftBudget - leftShiftWidth;
  } else {
    leftShiftWidth = targetWidth === 13 ? 1 : targetWidth === 14 ? 1.75 : 2.25;
    rightShiftWidth = shiftBudget - leftShiftWidth;
  }

  const leftShift = mod("ShiftLeft", "Shift", {
    mac: "⇧",
    macSub: "shift",
    w: leftShiftWidth,
  });
  const rightShift = mod("ShiftRight", "Shift", {
    mac: "⇧",
    macSub: "shift",
    w: rightShiftWidth,
  });

  if (standard === "ansi") {
    return [leftShift, ...Z_ROW, COMMA, PERIOD, SLASH, rightShift];
  }
  if (standard === "iso") {
    return [
      leftShift,
      ISO_INTL_BACKSLASH,
      ...Z_ROW,
      COMMA,
      PERIOD,
      SLASH,
      rightShift,
    ];
  }
  return [
    leftShift,
    ...Z_ROW,
    COMMA,
    PERIOD,
    SLASH,
    JIS_RO,
    rightShift,
  ];
}

type BottomVariant = "roomy" | "trimmed" | "inline96";

/**
 * Bottom modifier row. All three variants are fully testable (no hardware-only
 * Fn key) and are sized to leave room for inline arrow clusters:
 *  - roomy:   15u (100%, TKL, 60%) — arrows live elsewhere
 *  - trimmed: 13u (75%, 65%) — arrows sit at x = 13..16
 *  - inline96:12u (96%) — arrows sit at x = 12..15, numpad at x = 15.25
 */
function bottomRowCells(standard: Standard, variant: BottomVariant): KeyCell[] {
  const lctrl = (w: number) =>
    mod("ControlLeft", "Ctrl", { mac: "⌃", macSub: "control", w });
  const lwin = (w: number) =>
    mod("MetaLeft", "Win", { mac: "⌘", macSub: "command", w });
  const lalt = (w: number) =>
    mod("AltLeft", "Alt", { mac: "⌥", macSub: "option", w });
  const ralt = (w: number) =>
    mod("AltRight", "Alt", { mac: "⌥", macSub: "option", w });
  const rwin = (w: number) =>
    mod("MetaRight", "Win", { mac: "⌘", macSub: "command", w });
  const rctrl = (w: number) =>
    mod("ControlRight", "Ctrl", { mac: "⌃", macSub: "control", w });
  const menu = (w: number) => mod("ContextMenu", "Menu", { mac: "fn", w });
  const space = (w: number) => alpha("Space", "", { w });

  if (variant === "roomy") {
    if (standard === "jis") {
      return [
        lctrl(1.5),
        lwin(1.5),
        lalt(1.5),
        { ...LANG_MUHENKAN, w: 1 },
        space(3.25),
        { ...LANG_HENKAN, w: 1 },
        { ...LANG_KANA, w: 1 },
        ralt(1.25),
        rwin(1),
        menu(0.75),
        rctrl(1.25),
      ];
    }
    return [
      lctrl(1.25),
      lwin(1.25),
      lalt(1.25),
      space(6.25),
      ralt(1.25),
      rwin(1.25),
      menu(1.25),
      rctrl(1.25),
    ];
  }

  if (variant === "trimmed") {
    if (standard === "jis") {
      return [
        lctrl(1.25),
        lwin(1),
        lalt(1),
        { ...LANG_MUHENKAN, w: 1 },
        space(4.5),
        { ...LANG_HENKAN, w: 1 },
        { ...LANG_KANA, w: 1 },
        ralt(1),
        rctrl(1.25),
      ];
    }
    return [
      lctrl(1.25),
      lwin(1.25),
      lalt(1.25),
      space(6.25),
      ralt(1),
      rwin(1),
      rctrl(1),
    ];
  }

  // inline96
  if (standard === "jis") {
    return [
      lctrl(1.25),
      lwin(1),
      lalt(1),
      { ...LANG_MUHENKAN, w: 1 },
      space(3.75),
      { ...LANG_HENKAN, w: 1 },
      { ...LANG_KANA, w: 1 },
      ralt(1),
      rctrl(1),
    ];
  }
  return [lctrl(1.25), lwin(1.25), lalt(1.25), space(6.25), ralt(1), rctrl(1)];
}

/* -------------------------------------------------------------------------- */
/*                              Numpad & clusters                             */
/* -------------------------------------------------------------------------- */

/** Standard 17-key numpad anchored at its top-left corner. */
function numpadKeys(x: number, y: number): KeyDef[] {
  const keys: KeyDef[] = [];
  keys.push(
    ...placeRow(
      [
        mod("NumLock", "Num", { mac: "clear" }),
        mod("NumpadDivide", "/"),
        mod("NumpadMultiply", "*"),
        mod("NumpadSubtract", "-"),
      ],
      x,
      y,
    ),
  );
  keys.push(
    ...placeRow(
      [
        alpha("Numpad7", "7"),
        alpha("Numpad8", "8"),
        alpha("Numpad9", "9"),
        mod("NumpadAdd", "+", { h: 2 }),
      ],
      x,
      y + 1,
    ),
  );
  keys.push(
    ...placeRow(
      [alpha("Numpad4", "4"), alpha("Numpad5", "5"), alpha("Numpad6", "6")],
      x,
      y + 2,
    ),
  );
  keys.push(
    ...placeRow(
      [
        alpha("Numpad1", "1"),
        alpha("Numpad2", "2"),
        alpha("Numpad3", "3"),
        mod("NumpadEnter", "Enter", { mac: "enter", h: 2 }),
      ],
      x,
      y + 3,
    ),
  );
  keys.push(
    ...placeRow(
      [
        alpha("Numpad0", "0", { w: 2 }),
        alpha("NumpadDecimal", "."),
      ],
      x,
      y + 4,
    ),
  );
  return keys;
}

/* -------------------------------------------------------------------------- */
/*                             Layout compositions                            */
/* -------------------------------------------------------------------------- */

const F_ROW_Y = 0;
const MAIN_Y = 1.25;

function buildFull(standard: Standard): KeyboardLayout {
  const keys: KeyDef[] = [
    ...classicFunctionRow(F_ROW_Y),
    ...placeRow(NAV_TOP, 15.25, F_ROW_Y),
    ...placeRow(numberRowCells(standard), 0, MAIN_Y),
    ...placeRow(qwertyRowCells(standard), 0, MAIN_Y + 1),
    ...placeRow(homeRowCells(standard), 0, MAIN_Y + 2),
    ...placeRow(zxcvRowCells(standard, 15), 0, MAIN_Y + 3),
    ...placeRow(bottomRowCells(standard, "roomy"), 0, MAIN_Y + 4),
    ...placeRow(NAV_ROW_1, 15.25, MAIN_Y),
    ...placeRow(NAV_ROW_2, 15.25, MAIN_Y + 1),
    ...placeRow([ARROW_UP], 16.25, MAIN_Y + 3),
    ...placeRow(
      [ARROW_LEFT, ARROW_DOWN, ARROW_RIGHT],
      15.25,
      MAIN_Y + 4,
    ),
    ...numpadKeys(18.5, MAIN_Y),
  ];
  if (standard !== "ansi") keys.push(placeIsoEnter(13.5, MAIN_Y + 1));
  return { id: "full", standard, width: 22.5, height: 6.25, keys };
}

function buildCompact1800(standard: Standard): KeyboardLayout {
  const keys: KeyDef[] = [
    ...classicFunctionRow(F_ROW_Y),
    ...placeRow([NAV_TOP[0], PGUP_TOP, PGDN_TOP, DEL_TOP], 15.25, F_ROW_Y),
    ...placeRow(numberRowCells(standard), 0, MAIN_Y),
    ...placeRow(qwertyRowCells(standard), 0, MAIN_Y + 1),
    ...placeRow(homeRowCells(standard), 0, MAIN_Y + 2),
    ...placeRow(zxcvRowCells(standard, 13), 0, MAIN_Y + 3),
    ...placeRow([ARROW_UP], 13, MAIN_Y + 3),
    ...placeRow([END_RIGHT], 14, MAIN_Y + 3),
    ...placeRow(bottomRowCells(standard, "inline96"), 0, MAIN_Y + 4),
    ...placeRow([ARROW_LEFT], 12, MAIN_Y + 4),
    ...placeRow([ARROW_DOWN], 13, MAIN_Y + 4),
    ...placeRow([ARROW_RIGHT], 14, MAIN_Y + 4),
    ...numpadKeys(15.25, MAIN_Y),
  ];
  if (standard !== "ansi") keys.push(placeIsoEnter(13.5, MAIN_Y + 1));
  return {
    id: "compact1800",
    standard,
    width: 19.25,
    height: 6.25,
    keys,
  };
}

function buildTkl(standard: Standard): KeyboardLayout {
  const keys: KeyDef[] = [
    ...classicFunctionRow(F_ROW_Y),
    ...placeRow(NAV_TOP, 15.25, F_ROW_Y),
    ...placeRow(numberRowCells(standard), 0, MAIN_Y),
    ...placeRow(qwertyRowCells(standard), 0, MAIN_Y + 1),
    ...placeRow(homeRowCells(standard), 0, MAIN_Y + 2),
    ...placeRow(zxcvRowCells(standard, 15), 0, MAIN_Y + 3),
    ...placeRow(bottomRowCells(standard, "roomy"), 0, MAIN_Y + 4),
    ...placeRow(NAV_ROW_1, 15.25, MAIN_Y),
    ...placeRow(NAV_ROW_2, 15.25, MAIN_Y + 1),
    ...placeRow([ARROW_UP], 16.25, MAIN_Y + 3),
    ...placeRow(
      [ARROW_LEFT, ARROW_DOWN, ARROW_RIGHT],
      15.25,
      MAIN_Y + 4,
    ),
  ];
  if (standard !== "ansi") keys.push(placeIsoEnter(13.5, MAIN_Y + 1));
  return { id: "tkl", standard, width: 18.25, height: 6.25, keys };
}

function buildCompact75(standard: Standard): KeyboardLayout {
  const keys: KeyDef[] = [...placeRow([ESC], 0, F_ROW_Y)];
  F_KEYS.forEach((cell, index) => {
    keys.push(...placeRow([cell], 1 + index, F_ROW_Y));
  });
  keys.push(
    ...placeRow([NAV_TOP[0], NAV_ROW_1[0], DEL_TOP], 13, F_ROW_Y),
    ...placeRow(numberRowCells(standard), 0, MAIN_Y),
    ...placeRow([HOME_RIGHT], 15, MAIN_Y),
    ...placeRow(qwertyRowCells(standard), 0, MAIN_Y + 1),
    ...placeRow([PGUP_TOP], 15, MAIN_Y + 1),
    ...placeRow(homeRowCells(standard), 0, MAIN_Y + 2),
    ...placeRow([PGDN_TOP], 15, MAIN_Y + 2),
    ...placeRow(zxcvRowCells(standard, 14), 0, MAIN_Y + 3),
    ...placeRow([ARROW_UP], 14, MAIN_Y + 3),
    ...placeRow([END_RIGHT], 15, MAIN_Y + 3),
    ...placeRow(bottomRowCells(standard, "trimmed"), 0, MAIN_Y + 4),
    ...placeRow(
      [ARROW_LEFT, ARROW_DOWN, ARROW_RIGHT],
      13,
      MAIN_Y + 4,
    ),
  );
  if (standard !== "ansi") keys.push(placeIsoEnter(13.5, MAIN_Y + 1));
  return { id: "compact75", standard, width: 16, height: 6.25, keys };
}

function buildCompact65(standard: Standard): KeyboardLayout {
  const keys: KeyDef[] = [
    ...placeRow(numberRowCells(standard), 0, 0),
    ...placeRow([DEL_TOP], 15, 0),
    ...placeRow(qwertyRowCells(standard), 0, 1),
    ...placeRow([HOME_RIGHT], 15, 1),
    ...placeRow(homeRowCells(standard), 0, 2),
    ...placeRow([PGUP_TOP], 15, 2),
    ...placeRow(zxcvRowCells(standard, 14), 0, 3),
    ...placeRow([ARROW_UP], 14, 3),
    ...placeRow([END_RIGHT], 15, 3),
    ...placeRow(bottomRowCells(standard, "trimmed"), 0, 4),
    ...placeRow([ARROW_LEFT, ARROW_DOWN, ARROW_RIGHT], 13, 4),
  ];
  if (standard !== "ansi") keys.push(placeIsoEnter(13.5, 1));
  return { id: "compact65", standard, width: 16, height: 5, keys };
}

function buildCompact60(standard: Standard): KeyboardLayout {
  const keys: KeyDef[] = [
    ...placeRow(numberRowCells(standard), 0, 0),
    ...placeRow(qwertyRowCells(standard), 0, 1),
    ...placeRow(homeRowCells(standard), 0, 2),
    ...placeRow(zxcvRowCells(standard, 15), 0, 3),
    ...placeRow(bottomRowCells(standard, "roomy"), 0, 4),
  ];
  if (standard !== "ansi") keys.push(placeIsoEnter(13.5, 1));
  return { id: "compact60", standard, width: 15, height: 5, keys };
}

function buildMacBook(): KeyboardLayout {
  const keys: KeyDef[] = [...placeRow([ESC], 0, F_ROW_Y)];
  F_KEYS.forEach((cell, index) => {
    keys.push(...placeRow([cell], 1 + index, F_ROW_Y));
  });
  keys.push({
    code: "TouchId",
    win: "Power",
    mac: "Touch ID",
    x: 13.75,
    y: F_ROW_Y,
    w: 1.25,
    h: 1,
    tone: "mod",
    shape: "rect",
    icon: "fingerprint",
    reserved: true,
  });

  keys.push(
    ...placeRow(numberRowCells("ansi"), 0, MAIN_Y),
    ...placeRow(qwertyRowCells("ansi"), 0, MAIN_Y + 1),
    ...placeRow(homeRowCells("ansi"), 0, MAIN_Y + 2),
    ...placeRow(zxcvRowCells("ansi", 15), 0, MAIN_Y + 3),
  );

  const bottomY = MAIN_Y + 4;
  keys.push(
    ...placeRow(
      [
        mod("Fn", "fn", { mac: "fn", w: 1, reserved: true }),
        mod("ControlLeft", "Ctrl", {
          mac: "⌃",
          macSub: "control",
          w: 1,
        }),
        mod("AltLeft", "Alt", { mac: "⌥", macSub: "option", w: 1 }),
        mod("MetaLeft", "Win", { mac: "⌘", macSub: "command", w: 1.25 }),
        alpha("Space", "", { w: 5.5 }),
        mod("MetaRight", "Win", { mac: "⌘", macSub: "command", w: 1.25 }),
        mod("AltRight", "Alt", { mac: "⌥", macSub: "option", w: 1 }),
      ],
      0,
      bottomY,
    ),
    ...placeRow([ARROW_LEFT], 12, bottomY),
    // Half-height Up / Down keys stacked in the inverted-T cluster.
    ...placeRow([{ ...ARROW_UP, h: 0.5 }], 13, bottomY),
    {
      code: "ArrowDown",
      win: "↓",
      mac: "↓",
      x: 13,
      y: bottomY + 0.5,
      w: 1,
      h: 0.5,
      tone: "mod",
      shape: "rect",
    },
    ...placeRow([ARROW_RIGHT], 14, bottomY),
  );

  return { id: "macbook", standard: "apple", width: 15, height: 6.25, keys };
}

/**
 * Build the final key list for a form factor + physical standard.
 * Apple's layout is fixed (ANSI-like) and ignores ISO/JIS.
 */
export function buildLayout(id: LayoutId, standard: Standard): KeyboardLayout {
  if (id === "macbook") return buildMacBook();
  switch (id) {
    case "full":
      return buildFull(standard);
    case "compact1800":
      return buildCompact1800(standard);
    case "tkl":
      return buildTkl(standard);
    case "compact75":
      return buildCompact75(standard);
    case "compact65":
      return buildCompact65(standard);
    case "compact60":
      return buildCompact60(standard);
    default:
      return buildFull(standard);
  }
}

/** True for OS-reserved keys that browsers generally never dispatch. */
export function isTestableKey(key: KeyDef): boolean {
  return !key.reserved;
}

export function getTestableKeyCount(layout: KeyboardLayout): number {
  return layout.keys.reduce((total, key) => total + (isTestableKey(key) ? 1 : 0), 0);
}
