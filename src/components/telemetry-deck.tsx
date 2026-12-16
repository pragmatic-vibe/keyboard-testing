"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  Gauge,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ChatterEntry, KeyEventInfo } from "@/hooks/use-keyboard-test";
import {
  formatDelta,
  formatEventKey,
  formatMs,
  getFullKeyLabel,
  getLocationLabel,
} from "@/lib/keyboard";
import type { KeyDef, LegendMode } from "@/lib/layouts";
import { cn } from "@/lib/utils";

interface TelemetryDeckProps {
  layoutName: string;
  totalPhysicalKeys: number;
  testableKeys: number;
  testedKeys: number;
  pressedCount: number;
  peakNkro: number;
  totalPresses: number;
  lastEvent: KeyEventInfo | null;
  chatterCounts: Readonly<Record<string, number>>;
  chatterLog: readonly ChatterEntry[];
  keyByCode: ReadonlyMap<string, KeyDef>;
  legendMode: LegendMode;
}

/* --------------------------- Live hold duration --------------------------- */

function LiveHoldTime({ event }: { event: KeyEventInfo | null }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!event || event.phase !== "down") return;
    const timer = window.setInterval(() => {
      setElapsed(performance.now() - event.at);
    }, 33);
    return () => window.clearInterval(timer);
  }, [event]);

  if (!event) {
    return <span className="inspector-empty-value">—</span>;
  }
  if (event.phase === "up") {
    return <span>{formatMs(event.durationMs)}</span>;
  }
  return <span className="inspector-live-duration">{formatMs(elapsed)}</span>;
}

function InspectorField({
  label,
  children,
  highlight = false,
}: {
  label: string;
  children: ReactNode;
  highlight?: boolean;
}) {
  return (
    <div className={cn("inspector-field", highlight && "inspector-field-accent")}>
      <span className="telemetry-label">{label}</span>
      <span className="inspector-field-value">{children}</span>
    </div>
  );
}

/* --------------------------------- Deck ---------------------------------- */

export function TelemetryDeck({
  layoutName,
  totalPhysicalKeys,
  testableKeys,
  testedKeys,
  pressedCount,
  peakNkro,
  totalPresses,
  lastEvent,
  chatterCounts,
  chatterLog,
  keyByCode,
  legendMode,
}: TelemetryDeckProps) {
  const percent =
    testableKeys > 0 ? Math.round((testedKeys / testableKeys) * 100) : 0;
  const reservedKeys = Math.max(0, totalPhysicalKeys - testableKeys);

  const flaggedKeyCount = Object.keys(chatterCounts).length;
  const totalFlags = Object.values(chatterCounts).reduce(
    (total, count) => total + count,
    0,
  );
  const hasChatter = totalFlags > 0;

  const phase = lastEvent?.phase ?? "idle";
  const previewKey = lastEvent ? formatEventKey(lastEvent.key) : "—";
  const previewIsLong = previewKey.length > 3;

  return (
    <section
      className="telemetry-grid"
      aria-label="Telemetry and diagnostics"
    >
      {/* 1 — Key Event Details / Live Inspector */}
      <Card size="sm" className="telemetry-card">
        <CardHeader>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="card-icon" aria-hidden="true">
              <Activity className="size-4" />
            </span>
            <div className="min-w-0">
              <CardTitle>Key Event Details</CardTitle>
              <p className="card-kicker">Live event inspector</p>
            </div>
          </div>
          <CardAction>
            <Badge
              variant="outline"
              className={cn(
                "phase-badge",
                phase === "down" && "phase-badge-down",
                phase === "up" && "phase-badge-up",
              )}
            >
              <span className="phase-dot" aria-hidden="true" />
              {phase === "down"
                ? "Key down"
                : phase === "up"
                  ? "Released"
                  : "Waiting"}
            </Badge>
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-3">
          <div className="inspector-top">
            <div className="inspector-key-preview" aria-live="off">
              <span className="telemetry-label">event.key</span>
              <span
                className="inspector-key-value"
                data-long={previewIsLong ? "true" : undefined}
              >
                {previewKey}
              </span>
            </div>

            <div className="inspector-fields">
              <InspectorField label="event.code">
                <code className="telemetry-code">
                  {lastEvent?.code ?? "—"}
                </code>
              </InspectorField>
              <InspectorField label="keyCode (legacy)">
                <span className="telemetry-mono">
                  {lastEvent?.keyCode ?? "—"}
                </span>
              </InspectorField>
              <InspectorField label="location">
                {lastEvent ? (
                  <>
                    <span>{getLocationLabel(lastEvent.location)}</span>
                    <span className="inspector-muted">
                      {" "}
                      ({lastEvent.location})
                    </span>
                  </>
                ) : (
                  <span className="inspector-empty-value">—</span>
                )}
              </InspectorField>
              <InspectorField label="actuation (ms)" highlight>
                <LiveHoldTime
                  key={
                    lastEvent
                      ? `${lastEvent.code}-${lastEvent.at}-${lastEvent.phase}`
                      : "idle"
                  }
                  event={lastEvent}
                />
              </InspectorField>
            </div>
          </div>

          <p className="inspector-footnote">
            <span className="footnote-dot" aria-hidden="true" />
            <span>
              Raw <code>KeyboardEvent</code> fields mapped by physical{" "}
              <code>event.code</code> — independent of OS layout or IME.
            </span>
          </p>
        </CardContent>
      </Card>

      {/* 2 — NKRO & Coverage Stats */}
      <Card size="sm" className="telemetry-card">
        <CardHeader>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="card-icon" aria-hidden="true">
              <Gauge className="size-4" />
            </span>
            <div className="min-w-0">
              <CardTitle>NKRO &amp; Coverage</CardTitle>
              <p className="card-kicker">Rollover + keys tested</p>
            </div>
          </div>
          <CardAction>
            <Badge variant="outline" className="nkro-badge">
              {pressedCount > 0 ? `${pressedCount}K live` : "NKRO ready"}
            </Badge>
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-3.5">
          <div className="coverage-block">
            <div className="flex items-end justify-between gap-3">
              <div>
                <span className="telemetry-label">Keys tested</span>
                <div className="coverage-count" aria-live="polite">
                  <span className="coverage-number">{testedKeys}</span>
                  <span className="coverage-total"> / {testableKeys}</span>
                </div>
              </div>
              <Badge
                className={cn(
                  "coverage-badge",
                  percent === 100 && "coverage-badge-complete",
                )}
              >
                {percent}%
              </Badge>
            </div>

            <div
              className="coverage-track"
              role="progressbar"
              aria-label="Keys tested"
              aria-valuemin={0}
              aria-valuemax={testableKeys}
              aria-valuenow={testedKeys}
              aria-valuetext={`${testedKeys} of ${testableKeys} keys tested`}
            >
              <div
                className="coverage-fill"
                style={{ width: `${percent}%` }}
              />
            </div>

            <p className="coverage-note">
              {layoutName} · {totalPhysicalKeys} physical keys
              {reservedKeys > 0
                ? ` · ${reservedKeys} OS-reserved`
                : " · all switches testable"}
            </p>
          </div>

          <div className="nkro-grid">
            <div className="nkro-tile">
              <span className="telemetry-label">Pressed now</span>
              <div className="nkro-value-row">
                <span className="nkro-number">{pressedCount}</span>
                <span className="nkro-unit">
                  {pressedCount === 1 ? "key" : "keys"}
                </span>
                <span
                  className="nkro-meter"
                  aria-hidden="true"
                  title="Live simultaneous keydowns"
                >
                  {Array.from({ length: 6 }, (_, index) => (
                    <span
                      key={index}
                      className="nkro-seg"
                      data-on={index < pressedCount ? "true" : undefined}
                    />
                  ))}
                </span>
              </div>
            </div>

            <div className="nkro-tile nkro-tile-peak">
              <span className="telemetry-label">Peak NKRO</span>
              <div className="nkro-value-row">
                <span className="nkro-number">{peakNkro}</span>
                <span className="nkro-unit">
                  {peakNkro === 1 ? "key" : "keys"}
                </span>
                <span className="nkro-peak-tag" aria-hidden="true">
                  session
                </span>
              </div>
            </div>
          </div>

          <p className="inspector-footnote">
            <span className="footnote-dot footnote-dot-muted" aria-hidden="true" />
            {totalPresses} {totalPresses === 1 ? "press" : "presses"} logged ·
            hold several keys together to probe rollover.
          </p>
        </CardContent>
      </Card>

      {/* 3 — Switch Chatter Log */}
      <Card size="sm" className="telemetry-card">
        <CardHeader>
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={cn(
                "card-icon",
                hasChatter ? "card-icon-danger" : "card-icon-safe",
              )}
              aria-hidden="true"
            >
              {hasChatter ? (
                <TriangleAlert className="size-4" />
              ) : (
                <ShieldCheck className="size-4" />
              )}
            </span>
            <div className="min-w-0">
              <CardTitle>Switch Chatter Log</CardTitle>
              <p className="card-kicker">Double-fire detector · &lt; 50 ms</p>
            </div>
          </div>
          <CardAction>
            <Badge
              variant={hasChatter ? "destructive" : "secondary"}
              className="chatter-status-badge"
            >
              {hasChatter
                ? `${flaggedKeyCount} ${flaggedKeyCount === 1 ? "key" : "keys"} flagged`
                : "All clear"}
            </Badge>
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-2.5">
          {chatterLog.length === 0 ? (
            <div className="chatter-empty">
              <span className="chatter-empty-icon" aria-hidden="true">
                <ShieldCheck className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="chatter-empty-title">No double-fires detected</p>
                <p className="chatter-empty-copy">
                  If a switch fires twice within{" "}
                  <strong className="font-medium text-foreground">
                    50 ms
                  </strong>
                  , its keycap is flagged with a warning badge and the event is
                  logged here.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="chatter-summary">
                <span>
                  {totalFlags} {totalFlags === 1 ? "event" : "events"} across{" "}
                  {flaggedKeyCount} {flaggedKeyCount === 1 ? "key" : "keys"}
                </span>
                <span className="chatter-summary-threshold">
                  &lt; 50 ms apart
                </span>
              </div>

              <ul className="chatter-list" aria-label="Chatter events">
                {chatterLog.map((entry) => {
                  const label = getFullKeyLabel(
                    entry.code,
                    keyByCode,
                    legendMode,
                    entry.key,
                  );
                  return (
                    <li key={entry.id} className="chatter-row">
                      <span className="chatter-row-dot" aria-hidden="true" />
                      <span className="chatter-row-key">{label}</span>
                      <code className="chatter-row-code">{entry.code}</code>
                      <Badge
                        variant="destructive"
                        className="chatter-row-delta"
                      >
                        {formatDelta(entry.deltaMs)}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
