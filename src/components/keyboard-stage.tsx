"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { History, Radio } from "lucide-react";
import { Keycap } from "@/components/keycap";
import { getKeyLabel } from "@/lib/keyboard";
import type { HistoryEntry } from "@/hooks/use-keyboard-test";
import {
  STANDARD_LABELS,
  type KeyDef,
  type KeyboardLayout,
  type LegendMode,
  type Standard,
} from "@/lib/layouts";
import { cn } from "@/lib/utils";

interface KeyboardStageProps {
  layout: KeyboardLayout;
  layoutName: string;
  standard: Standard;
  legendMode: LegendMode;
  keyByCode: ReadonlyMap<string, KeyDef>;
  pressed: ReadonlySet<string>;
  tested: ReadonlySet<string>;
  chatterCounts: Readonly<Record<string, number>>;
  history: readonly HistoryEntry[];
  pressedCount: number;
}

type ViewportStyle = CSSProperties & {
  "--cols": number;
  "--rows": number;
};

const STATE_LEGEND = [
  { label: "Idle", className: "state-swatch state-swatch-idle" },
  { label: "Pressed", className: "state-swatch state-swatch-pressed" },
  { label: "Tested", className: "state-swatch state-swatch-tested" },
  { label: "Chatter", className: "state-swatch state-swatch-chatter" },
];

export function KeyboardStage({
  layout,
  layoutName,
  standard,
  legendMode,
  keyByCode,
  pressed,
  tested,
  chatterCounts,
  history,
  pressedCount,
}: KeyboardStageProps) {
  const tickerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ticker = tickerRef.current;
    if (!ticker) return;
    ticker.scrollTo({ left: ticker.scrollWidth, behavior: "smooth" });
  }, [history]);

  const viewportStyle: ViewportStyle = {
    "--cols": layout.width,
    "--rows": layout.height,
    maxWidth: `calc(${layout.width} * 56px + 44px)`,
  };

  const isActive = pressedCount > 0;

  return (
    <section className="stage-shell" aria-label="Interactive keyboard stage">
      <div className="stage-top">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={cn("live-pill", isActive && "live-pill-active")}>
            <span className="live-dot" aria-hidden="true" />
            {isActive ? `${pressedCount} down` : "Live"}
          </span>
          <p className="stage-caption hidden truncate sm:block">
            Listening on <code>window</code> · switches mapped by{" "}
            <code>event.code</code>
          </p>
          <p className="stage-caption sm:hidden">
            {layout.width >= 16
              ? "Mapped by event.code · Swipe ↔"
              : "Mapped by event.code"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span className="stage-spec hidden lg:inline">
            {layoutName} · {layout.standard === "apple" ? "Apple ANSI" : STANDARD_LABELS[standard]} ·{" "}
            {layout.keys.length} keys · {layout.width}×{layout.height}u
          </span>
          <div
            className="state-legend"
            aria-label="Key state legend: idle, pressed, tested, chatter"
          >
            {STATE_LEGEND.map((item) => (
              <span key={item.label} className="state-legend-item">
                <span className={item.className} aria-hidden="true" />
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="stage-chassis-wrap">
        <div className="keyboard-scroller">
          <div className="keyboard-viewport" style={viewportStyle}>
            <div className="keyboard-chassis" data-layout={layout.id}>
              <span className="chassis-screw chassis-screw-tl" aria-hidden="true" />
              <span className="chassis-screw chassis-screw-tr" aria-hidden="true" />
              <span className="chassis-screw chassis-screw-bl" aria-hidden="true" />
              <span className="chassis-screw chassis-screw-br" aria-hidden="true" />
              <span className="chassis-wordmark" aria-hidden="true">
                KEYMARK · STUDIO SERIES 01 · NKRO
              </span>

              <div
                className="keyboard-field"
                style={{ aspectRatio: `${layout.width} / ${layout.height}` }}
              >
                {layout.keys.map((keyDef) => (
                  <Keycap
                    key={keyDef.code}
                    keyDef={keyDef}
                    legendMode={legendMode}
                    isPressed={pressed.has(keyDef.code)}
                    isTested={tested.has(keyDef.code)}
                    chatterCount={chatterCounts[keyDef.code] ?? 0}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="history-bar">
        <div className="history-label">
          <History className="size-3.5" aria-hidden="true" />
          <span>Key history</span>
          <span className="history-count">{history.length}/20</span>
        </div>

        <div
          ref={tickerRef}
          className="ticker-scroll"
          aria-label={`Last ${history.length} pressed keys, newest at the right`}
        >
          {history.length === 0 ? (
            <span className="ticker-empty">
              <Radio className="size-3.5" aria-hidden="true" />
              Press any key to start the stream…
            </span>
          ) : (
            history.map((entry, index) => {
              const label = getKeyLabel(
                entry.code,
                keyByCode,
                legendMode,
                entry.key,
              );
              return (
                <span
                  key={entry.id}
                  className="history-chip"
                  title={`${entry.code} · press #${index + 1} of ${history.length}`}
                >
                  <span className="history-chip-index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="history-chip-label">{label}</span>
                </span>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
