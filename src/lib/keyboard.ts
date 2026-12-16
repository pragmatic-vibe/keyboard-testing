import type { KeyDef, KeyLegends, LegendMode } from "@/lib/layouts";

/** Two keydowns closer than this (ms) are flagged as switch chatter. */
export const CHATTER_THRESHOLD_MS = 50;
/** Maximum gap between two Esc presses for the reset shortcut. */
export const DOUBLE_ESC_WINDOW_MS = 550;
export const HISTORY_LIMIT = 20;
export const CHATTER_LOG_LIMIT = 32;

const LOCATION_LABELS: Record<number, string> = {
  0: "Standard",
  1: "Left",
  2: "Right",
  3: "Numpad",
};

export function getLocationLabel(location: number): string {
  return LOCATION_LABELS[location] ?? "Standard";
}

/** Make raw `event.key` values readable in the inspector. */
export function formatEventKey(key: string): string {
  if (key === " ") return "Space";
  return key;
}

export function formatMs(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${Math.max(0, Math.round(value))} ms`;
}

export function formatDelta(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)} ms`;
}

const GLYPH_LEGENDS = new Set([
  "⌘",
  "⌥",
  "⌃",
  "⇧",
  "⌫",
  "⌦",
  "←",
  "↑",
  "→",
  "↓",
  "⏎",
  "⌤",
  "⎋",
  "⇥",
]);

export function isGlyphLegend(value: string): boolean {
  return GLYPH_LEGENDS.has(value);
}

export type ActiveLegendMode = Exclude<LegendMode, "blank">;

export interface ResolvedLegend {
  primary: string;
  sub?: string;
  shift?: string;
  glyph: boolean;
}

/** Resolve Win/macOS primary, secondary and shifted legends for a key. */
export function resolveLegend(
  key: Pick<
    KeyLegends,
    "win" | "mac" | "winSub" | "macSub" | "shift" | "macShift"
  >,
  mode: ActiveLegendMode,
): ResolvedLegend {
  const isMac = mode === "mac";
  const primary = isMac ? key.mac : key.win;
  const sub = isMac ? key.macSub : key.winSub;
  const shift = isMac ? (key.macShift ?? key.shift) : key.shift;
  return {
    primary,
    ...(sub ? { sub } : {}),
    ...(shift ? { shift } : {}),
    glyph: isGlyphLegend(primary),
  };
}

/** Compact label for a physical key, used by the ticker and chatter log. */
export function getKeyLabel(
  code: string,
  keyByCode: ReadonlyMap<string, KeyDef>,
  mode: LegendMode,
  fallbackEventKey?: string,
): string {
  const key = keyByCode.get(code);
  if (key) {
    if (mode === "blank") {
      return fallbackEventKey ? formatEventKey(fallbackEventKey) : code;
    }
    const legend = resolveLegend(key, mode);
    if (!legend.primary) {
      return "Space";
    }
    if (legend.glyph && legend.sub) {
      return `${legend.primary} ${legend.sub}`;
    }
    return legend.primary;
  }
  if (fallbackEventKey) return formatEventKey(fallbackEventKey);
  return code.replace(/^Key/, "") || "—";
}

/** Full human label including Mac sub-legends when present. */
export function getFullKeyLabel(
  code: string,
  keyByCode: ReadonlyMap<string, KeyDef>,
  mode: LegendMode,
  fallbackEventKey?: string,
): string {
  const key = keyByCode.get(code);
  if (key && mode !== "blank") {
    const legend = resolveLegend(key, mode);
    if (!legend.primary) return "Space";
    if (legend.glyph && legend.sub) return `${legend.primary} ${legend.sub}`;
    return legend.primary;
  }
  return getKeyLabel(code, keyByCode, mode, fallbackEventKey);
}
