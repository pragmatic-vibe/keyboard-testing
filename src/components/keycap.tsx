import type { CSSProperties, ReactNode } from "react";
import { Fingerprint, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  isGlyphLegend,
  resolveLegend,
  type ResolvedLegend,
} from "@/lib/keyboard";
import type { KeyDef, LegendMode } from "@/lib/layouts";

export type KeyVisualState = "idle" | "pressed" | "tested";

interface KeycapProps {
  keyDef: KeyDef;
  legendMode: LegendMode;
  isPressed: boolean;
  isTested: boolean;
  chatterCount: number;
}

type KeyStyle = CSSProperties & {
  "--x": number;
  "--y": number;
  "--w": number;
  "--h": number;
};

const CJK_PATTERN = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;
const ARROW_GLYPHS = new Set(["←", "↑", "→", "↓"]);

function computeLegendFontSize(
  primary: string,
  widthUnits: number,
  heightUnits: number,
  options: { hasSub: boolean; hasIcon: boolean; glyph: boolean },
): number {
  if (!primary) return 0.2;
  const innerWidth = Math.max(0.35, widthUnits - 0.16);
  const perChar = CJK_PATTERN.test(primary) ? 0.98 : 0.6;
  const base = options.glyph
    ? ARROW_GLYPHS.has(primary)
      ? 0.3
      : 0.33
    : primary.length <= 1
      ? 0.3
      : primary.length === 2
        ? 0.25
        : 0.205;
  const widthFit = innerWidth / Math.max(1, primary.length * perChar);
  let size = Math.min(base, widthFit);
  if (options.hasIcon) size = Math.min(size, 0.155);
  else if (options.hasSub) size = Math.min(size, 0.25);
  const heightCap = heightUnits < 1 ? 0.22 : options.hasIcon || options.hasSub ? 0.27 : 0.33;
  return Math.max(0.105, Math.min(size, heightCap));
}

/* --------------------------- ISO Enter SVG shape -------------------------- */

// 1.5u × 2u bounding box at 40px per unit: the inverted-L Return key.
const ISO_POINTS: [number, number][] = [
  [0, 0],
  [60, 0],
  [60, 80],
  [10, 80],
  [10, 40],
  [0, 40],
];

function roundedPolygonPath(points: [number, number][], radius: number): string {
  const length = points.length;
  const fmt = (value: number) => Number(value.toFixed(2));
  const segments: string[] = [];

  for (let index = 0; index < length; index += 1) {
    const previous = points[(index - 1 + length) % length];
    const current = points[index];
    const next = points[(index + 1) % length];

    const inX = previous[0] - current[0];
    const inY = previous[1] - current[1];
    const outX = next[0] - current[0];
    const outY = next[1] - current[1];
    const inLength = Math.hypot(inX, inY) || 1;
    const outLength = Math.hypot(outX, outY) || 1;
    const corner = Math.min(radius, inLength / 2, outLength / 2);

    const startX = current[0] + (inX / inLength) * corner;
    const startY = current[1] + (inY / inLength) * corner;
    const endX = current[0] + (outX / outLength) * corner;
    const endY = current[1] + (outY / outLength) * corner;

    segments.push(
      `${index === 0 ? "M" : "L"} ${fmt(startX)} ${fmt(startY)} Q ${fmt(current[0])} ${fmt(current[1])} ${fmt(endX)} ${fmt(endY)}`,
    );
  }

  return `${segments.join(" ")} Z`;
}

const ISO_ENTER_PATH = roundedPolygonPath(ISO_POINTS, 6);

function LegendBody({
  legend,
  fontSize,
  subFontSize,
}: {
  legend: ResolvedLegend;
  fontSize: number;
  subFontSize: number;
}) {
  return (
    <span className="key-legend-wrap">
      <span
        className={cn("key-legend", legend.glyph && "key-legend-glyph")}
        style={{ fontSize: `calc(var(--u) * ${fontSize.toFixed(4)})` }}
      >
        {legend.primary}
      </span>
      {legend.sub ? (
        <span
          className="key-sub"
          style={{ fontSize: `calc(var(--u) * ${subFontSize.toFixed(4)})` }}
        >
          {legend.sub}
        </span>
      ) : null}
    </span>
  );
}

function IsoEnterCap({
  legend,
  legendMode,
  keyDef,
}: {
  legend: ResolvedLegend | null;
  legendMode: LegendMode;
  keyDef: KeyDef;
}) {
  const primary = legend?.primary ?? "";
  const fontSize = computeLegendFontSize(primary, keyDef.w, keyDef.h, {
    hasSub: Boolean(legend?.sub),
    hasIcon: false,
    glyph: Boolean(legend && isGlyphLegend(primary)),
  });
  const subFontSize = Math.min(0.115, Math.max(0.09, fontSize * 0.5));

  return (
    <div className="key-cap key-cap-iso">
      <svg
        className="iso-svg"
        viewBox="0 0 60 80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="iso-enter-face" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--cap-top)" }} />
            <stop offset="100%" style={{ stopColor: "var(--cap-bottom)" }} />
          </linearGradient>
        </defs>
        <path
          d={ISO_ENTER_PATH}
          transform="translate(0 4)"
          fill="var(--cap-edge)"
        />
        <path
          d={ISO_ENTER_PATH}
          fill="url(#iso-enter-face)"
          stroke="var(--cap-border)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </svg>
      {legendMode !== "blank" && legend ? (
        <div className="iso-legend">
          <LegendBody
            legend={legend}
            fontSize={fontSize}
            subFontSize={subFontSize}
          />
        </div>
      ) : null}
    </div>
  );
}

/* --------------------------------- Keycap --------------------------------- */

export function Keycap({
  keyDef,
  legendMode,
  isPressed,
  isTested,
  chatterCount,
}: KeycapProps) {
  const state: KeyVisualState = isPressed
    ? "pressed"
    : isTested
      ? "tested"
      : "idle";

  const style: KeyStyle = {
    "--x": keyDef.x,
    "--y": keyDef.y,
    "--w": keyDef.w,
    "--h": keyDef.h,
  };

  const isIsoEnter = keyDef.shape === "iso-enter";
  const legend =
    legendMode === "blank" ? null : resolveLegend(keyDef, legendMode);
  const primary = legend?.primary ?? "";
  const sub = legend?.sub;
  const shift = legend?.shift;
  const hasIcon = keyDef.icon === "fingerprint" && legend !== null;
  const isBlank = legendMode === "blank";
  const isSpace = legend !== null && primary === "" && !hasIcon;

  const fontSize = computeLegendFontSize(primary, keyDef.w, keyDef.h, {
    hasSub: Boolean(sub),
    hasIcon,
    glyph: Boolean(legend?.glyph),
  });
  const subFontSize = Math.min(0.118, Math.max(0.09, fontSize * 0.5));
  const hasChatter = chatterCount > 0;

  const screenReaderLabel = isBlank
    ? `${keyDef.code} key (blank legend)`
    : `${primary || keyDef.code} key (${keyDef.code})`;

  let capContent: ReactNode;
  if (isIsoEnter) {
    capContent = (
      <IsoEnterCap
        legend={legend}
        legendMode={legendMode}
        keyDef={keyDef}
      />
    );
  } else {
    capContent = (
      <div className="key-cap">
        {legend && hasIcon ? (
          <span className="key-legend-wrap key-touchid">
            <Fingerprint className="key-touch-icon" strokeWidth={1.9} aria-hidden="true" />
            <span
              className="key-legend"
              style={{ fontSize: `calc(var(--u) * ${fontSize.toFixed(4)})` }}
            >
              {primary}
            </span>
          </span>
        ) : isSpace ? (
          <span className="key-space-dash" aria-hidden="true" />
        ) : legend && primary ? (
          <>
            {shift ? (
              <span className="key-shift" aria-hidden="true">
                {shift}
              </span>
            ) : null}
            <LegendBody
              legend={legend}
              fontSize={fontSize}
              subFontSize={subFontSize}
            />
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn("key", isIsoEnter && "key-iso")}
      style={style}
      data-code={keyDef.code}
      data-tone={keyDef.tone}
      data-state={state}
      data-shape={keyDef.shape}
      data-half={keyDef.h < 1 ? "true" : undefined}
      data-chatter={hasChatter ? "true" : undefined}
      role="img"
      aria-label={
        hasChatter
          ? `${screenReaderLabel}, chatter flagged ${chatterCount} ${chatterCount === 1 ? "time" : "times"}`
          : screenReaderLabel
      }
    >
      {capContent}
      {hasChatter ? (
        <span
          className="key-chatter"
          title={`Chatter detected: ${chatterCount}× under 50 ms`}
        >
          <TriangleAlert className="key-chatter-icon" aria-hidden="true" />
        </span>
      ) : null}
    </div>
  );
}
