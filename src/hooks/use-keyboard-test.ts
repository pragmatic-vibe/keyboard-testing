"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SwitchSoundEngine, type KeyPhase, type SwitchProfile } from "@/lib/audio";
import {
  CHATTER_LOG_LIMIT,
  CHATTER_THRESHOLD_MS,
  DOUBLE_ESC_WINDOW_MS,
  HISTORY_LIMIT,
} from "@/lib/keyboard";

export interface KeyEventInfo {
  code: string;
  key: string;
  keyCode: number;
  location: number;
  phase: KeyPhase;
  /** performance.now() timestamp of the event. */
  at: number;
  /** Keydown → keyup duration in ms. Null while the key is still held. */
  durationMs: number | null;
}

export interface HistoryEntry {
  id: number;
  code: string;
  /** Raw event.key, used as a fallback label when legends are blank. */
  key: string;
}

export interface ChatterEntry {
  id: number;
  code: string;
  key: string;
  deltaMs: number;
  at: number;
}

export interface UseKeyboardTestOptions {
  soundEnabled: boolean;
  soundProfile: SwitchProfile;
  /** 0…1 */
  volume: number;
}

export interface KeyboardTestController {
  pressed: ReadonlySet<string>;
  tested: ReadonlySet<string>;
  peakNkro: number;
  lastEvent: KeyEventInfo | null;
  history: readonly HistoryEntry[];
  chatterCounts: Readonly<Record<string, number>>;
  chatterLog: readonly ChatterEntry[];
  totalPresses: number;
  resetAll: () => void;
}

const IGNORE_SELECTOR = [
  "input",
  "textarea",
  "select",
  '[contenteditable="true"]',
  '[role="dialog"]',
  '[role="listbox"]',
  '[role="option"]',
  '[data-slot="dialog-content"]',
  '[data-slot="select-content"]',
].join(", ");

/**
 * Global keyboard diagnostics engine.
 *
 * Keys are tracked strictly by `event.code` (physical switch position) so the
 * tester is independent of the OS layout, IME state (e.g. Vietnamese Telex /
 * VNI) or modifier keys. Browser shortcuts are cancelled for all normal keys;
 * only open dialogs, selects and text fields are allowed to consume input.
 */
export function useKeyboardTest({
  soundEnabled,
  soundProfile,
  volume,
}: UseKeyboardTestOptions): KeyboardTestController {
  const [pressed, setPressed] = useState<Set<string>>(() => new Set());
  const [tested, setTested] = useState<Set<string>>(() => new Set());
  const [peakNkro, setPeakNkro] = useState(0);
  const [lastEvent, setLastEvent] = useState<KeyEventInfo | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [chatterCounts, setChatterCounts] = useState<Record<string, number>>({});
  const [chatterLog, setChatterLog] = useState<ChatterEntry[]>([]);
  const [totalPresses, setTotalPresses] = useState(0);

  const optionsRef = useRef({ soundEnabled, soundProfile, volume });
  const engineRef = useRef<SwitchSoundEngine | null>(null);

  const pressedRef = useRef<Set<string>>(new Set());
  const pressedAtRef = useRef<Map<string, number>>(new Map());
  const lastDownRef = useRef<Map<string, number>>(new Map());
  const lastEscRef = useRef(0);
  const nextIdRef = useRef(0);

  useEffect(() => {
    optionsRef.current = { soundEnabled, soundProfile, volume };
  }, [soundEnabled, soundProfile, volume]);

  const resetAll = useCallback(() => {
    pressedRef.current = new Set();
    pressedAtRef.current.clear();
    lastDownRef.current.clear();
    lastEscRef.current = 0;
    setPressed(new Set());
    setTested(new Set());
    setPeakNkro(0);
    setLastEvent(null);
    setHistory([]);
    setChatterCounts({});
    setChatterLog([]);
    setTotalPresses(0);
  }, []);

  useEffect(() => {
    const nextId = () => {
      nextIdRef.current += 1;
      return nextIdRef.current;
    };

    const playSound = (phase: KeyPhase) => {
      const current = optionsRef.current;
      if (!current.soundEnabled || current.volume <= 0) return;
      if (!engineRef.current) engineRef.current = new SwitchSoundEngine();
      engineRef.current.play(current.soundProfile, phase, current.volume);
    };

    const shouldIgnore = (event: KeyboardEvent): boolean => {
      if (event.isComposing) return true;
      // An open Radix dialog or select owns the keyboard until it closes.
      if (
        document.querySelector(
          '[data-slot="dialog-content"], [data-slot="select-content"]',
        )
      ) {
        return true;
      }
      const target = event.target;
      if (target instanceof Element && target.closest(IGNORE_SELECTOR)) {
        return true;
      }
      return false;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnore(event)) return;

      // Cancel browser navigation, scrolling, menu activation and fn shortcuts.
      event.preventDefault();
      if (event.repeat) return;

      const now = performance.now();
      const { code, key, keyCode, location } = event;

      // Synthesize immediately — before any React state work.
      playSound("down");

      // Double-Esc (within 550 ms) resets the whole session.
      if (code === "Escape") {
        if (now - lastEscRef.current <= DOUBLE_ESC_WINDOW_MS) {
          resetAll();
          lastEscRef.current = 0;
          return;
        }
        lastEscRef.current = now;
      }

      // Chatter / double-click detection: two keydowns under 50 ms apart.
      const previousDown = lastDownRef.current.get(code);
      if (previousDown !== undefined) {
        const delta = now - previousDown;
        if (delta > 0 && delta < CHATTER_THRESHOLD_MS) {
          setChatterCounts((previous) => ({
            ...previous,
            [code]: (previous[code] ?? 0) + 1,
          }));
          setChatterLog((previous) =>
            [
              {
                id: nextId(),
                code,
                key,
                deltaMs: Math.round(delta * 10) / 10,
                at: Date.now(),
              },
              ...previous,
            ].slice(0, CHATTER_LOG_LIMIT),
          );
        }
      }
      lastDownRef.current.set(code, now);

      pressedRef.current.add(code);
      pressedAtRef.current.set(code, now);
      const liveCount = pressedRef.current.size;

      setPressed(new Set(pressedRef.current));
      setTested((previous) => {
        if (previous.has(code)) return previous;
        const next = new Set(previous);
        next.add(code);
        return next;
      });
      setPeakNkro((previous) => Math.max(previous, liveCount));
      setTotalPresses((previous) => previous + 1);
      setHistory((previous) => [
        ...previous.slice(-(HISTORY_LIMIT - 1)),
        { id: nextId(), code, key },
      ]);
      setLastEvent({
        code,
        key,
        keyCode,
        location,
        phase: "down",
        at: now,
        durationMs: null,
      });
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (shouldIgnore(event)) return;
      event.preventDefault();

      const { code, key, keyCode, location } = event;
      const downAt = pressedAtRef.current.get(code);
      const wasPressed = pressedRef.current.delete(code);
      if (!wasPressed && downAt === undefined) return;

      pressedAtRef.current.delete(code);
      const now = performance.now();
      const durationMs = downAt !== undefined ? Math.max(0, now - downAt) : null;

      setPressed(new Set(pressedRef.current));
      setLastEvent({
        code,
        key,
        keyCode,
        location,
        phase: "up",
        at: now,
        durationMs,
      });
      playSound("up");
    };

    const releaseAll = () => {
      if (pressedRef.current.size === 0) return;
      pressedRef.current.clear();
      pressedAtRef.current.clear();
      setPressed(new Set());
      // The matching keyup will never arrive once focus leaves the window, so
      // never leave the inspector stuck in a live "key down" state.
      setLastEvent((previous) =>
        previous && previous.phase === "down" ? null : previous,
      );
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", releaseAll);
    document.addEventListener("visibilitychange", releaseAll);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", releaseAll);
      document.removeEventListener("visibilitychange", releaseAll);
    };
  }, [resetAll]);

  return {
    pressed,
    tested,
    peakNkro,
    lastEvent,
    history,
    chatterCounts,
    chatterLog,
    totalPresses,
    resetAll,
  };
}
