"use client";

import { useMemo, useState, type PointerEvent } from "react";
import {
  Keyboard,
  Moon,
  RotateCcw,
  Sun,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ControlToolbar } from "@/components/control-toolbar";
import { HelpDialog } from "@/components/help-dialog";
import { KeyboardStage } from "@/components/keyboard-stage";
import { TelemetryDeck } from "@/components/telemetry-deck";
import { Button } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useKeyboardTest } from "@/hooks/use-keyboard-test";
import { SWITCH_PROFILES, type SwitchProfile } from "@/lib/audio";
import {
  buildLayout,
  getLayoutOption,
  isTestableKey,
  normalizeStandard,
  type LayoutId,
  type LegendMode,
  type Standard,
} from "@/lib/layouts";
import { cn } from "@/lib/utils";

function toggleTheme() {
  const root = document.documentElement;
  const nextDark = !root.classList.contains("dark");
  root.classList.toggle("dark", nextDark);
  try {
    window.localStorage.setItem("keymark-theme", nextDark ? "dark" : "light");
  } catch {
    // Storage can be disabled in private contexts; theming still works.
  }
}

function blurSliderThumb(event: PointerEvent<HTMLDivElement>) {
  const target = event.target;
  if (target instanceof Element) {
    const thumb = target.closest('[role="slider"]');
    if (thumb instanceof HTMLElement) thumb.blur();
  }
}

export function KeyboardTester() {
  const [layoutId, setLayoutId] = useState<LayoutId>("full");
  const [standard, setStandard] = useState<Standard>("ansi");
  const [legendMode, setLegendMode] = useState<LegendMode>("win");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundProfile, setSoundProfile] = useState<SwitchProfile>("yellow");
  const [volume, setVolume] = useState(0.5);

  const kb = useKeyboardTest({ soundEnabled, soundProfile, volume });

  const isAppleLayout = layoutId === "macbook";
  const effectiveStandard = normalizeStandard(layoutId, standard);
  const effectiveLegendMode: LegendMode =
    isAppleLayout && legendMode !== "blank" ? "mac" : legendMode;

  const layout = useMemo(
    () => buildLayout(layoutId, standard),
    [layoutId, standard],
  );
  const keyByCode = useMemo(
    () => new Map(layout.keys.map((keyDef) => [keyDef.code, keyDef])),
    [layout],
  );
  const testableKeys = useMemo(
    () => layout.keys.filter(isTestableKey),
    [layout],
  );
  const testedKeys = useMemo(
    () =>
      testableKeys.reduce(
        (total, keyDef) => total + (kb.tested.has(keyDef.code) ? 1 : 0),
        0,
      ),
    [testableKeys, kb.tested],
  );

  const option = getLayoutOption(layoutId);
  const layoutName =
    layoutId === "macbook"
      ? "MacBook / Magic Keyboard"
      : `${option.percent} ${option.name}`;
  const pressedCount = kb.pressed.size;
  const volumePercent = Math.round(volume * 100);

  return (
    <div className="app-root">
      <div className="app-backdrop" aria-hidden="true" />

      <header className="site-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <Keyboard className="size-[18px]" />
            </span>
            <div className="brand-copy">
              <div className="brand-title-row">
                <span className="brand-name">KeyMark</span>
                <span className="brand-tag">Studio</span>
              </div>
              <p className="brand-sub">Keyboard diagnostics bench</p>
            </div>
          </div>

          <div className="header-controls">
            <div
              className="sound-cluster"
              role="group"
              aria-label="Switch sound simulator"
            >
              <div className="sound-toggle-group">
                <span
                  className={cn(
                    "sound-icon",
                    soundEnabled && "sound-icon-on",
                  )}
                  aria-hidden="true"
                >
                  {soundEnabled ? (
                    <Volume2 className="size-3.5" />
                  ) : (
                    <VolumeX className="size-3.5" />
                  )}
                </span>
                <label htmlFor="sound-toggle" className="sound-toggle-label">
                  Sound
                </label>
                <Switch
                  id="sound-toggle"
                  size="sm"
                  checked={soundEnabled}
                  onCheckedChange={setSoundEnabled}
                  aria-label="Toggle synthesized switch sounds"
                />
              </div>

              <Separator orientation="vertical" className="sound-separator" />

              <Select
                value={soundProfile}
                onValueChange={(value) =>
                  setSoundProfile(value as SwitchProfile)
                }
              >
                <SelectTrigger
                  size="sm"
                  className="sound-profile-select"
                  aria-label="Switch sound profile"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" align="end" sideOffset={6}>
                  {SWITCH_PROFILES.map((profile) => (
                    <SelectItem key={profile.id} value={profile.id}>
                      <span className="sound-profile-option">
                        <span
                          className={cn("sound-profile-dot", profile.dotClass)}
                          aria-hidden="true"
                        />
                        {profile.family} · {profile.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div
                className={cn(
                  "sound-volume",
                  !soundEnabled && "sound-volume-disabled",
                )}
              >
                <Volume1 className="size-3.5" aria-hidden="true" />
                <Slider
                  className="sound-slider"
                  value={[volumePercent]}
                  min={0}
                  max={100}
                  step={1}
                  onValueChange={(values) =>
                    setVolume((values[0] ?? 0) / 100)
                  }
                  onPointerUp={blurSliderThumb}
                  disabled={!soundEnabled}
                  aria-label="Switch sound volume"
                />
                <span className="sound-volume-value">{volumePercent}%</span>
              </div>
            </div>

            <Separator orientation="vertical" className="header-separator" />

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="header-icon-button"
                  onClick={toggleTheme}
                  aria-label="Toggle light or dark theme"
                >
                  <Moon className="theme-icon-moon size-4" aria-hidden="true" />
                  <Sun className="theme-icon-sun size-4" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={8}>
                Toggle light / dark theme
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="reset-button"
                  onClick={kb.resetAll}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span className="reset-button-label">Reset All Keys</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent
                side="bottom"
                sideOffset={8}
                className="items-center gap-2"
              >
                Reset all keys
                <KbdGroup>
                  <Kbd>Esc</Kbd>
                  <Kbd>Esc</Kbd>
                </KbdGroup>
              </TooltipContent>
            </Tooltip>

            <HelpDialog />
          </div>
        </div>
      </header>

      <main className="app-main">
        <ControlToolbar
          layoutId={layoutId}
          standard={standard}
          effectiveStandard={effectiveStandard}
          legendMode={legendMode}
          isAppleLayout={isAppleLayout}
          onLayoutChange={setLayoutId}
          onStandardChange={setStandard}
          onLegendChange={setLegendMode}
        />

        <KeyboardStage
          layout={layout}
          layoutName={layoutName}
          standard={effectiveStandard}
          legendMode={effectiveLegendMode}
          keyByCode={keyByCode}
          pressed={kb.pressed}
          tested={kb.tested}
          chatterCounts={kb.chatterCounts}
          history={kb.history}
          pressedCount={pressedCount}
        />

        <TelemetryDeck
          layoutName={layoutName}
          totalPhysicalKeys={layout.keys.length}
          testableKeys={testableKeys.length}
          testedKeys={testedKeys}
          pressedCount={pressedCount}
          peakNkro={kb.peakNkro}
          totalPresses={kb.totalPresses}
          lastEvent={kb.lastEvent}
          chatterCounts={kb.chatterCounts}
          chatterLog={kb.chatterLog}
          keyByCode={keyByCode}
          legendMode={effectiveLegendMode}
        />

        <footer className="app-footer">
          <p className="footer-copy">
            <span className="footer-brand">KeyMark</span>
            <span className="footer-slash">/</span>
            Physical switches mapped by <code>event.code</code> — independent
            of OS layout, Telex / VNI IME or remapped legends.
          </p>
          <div className="footer-hints">
            <span>Double-tap</span>
            <KbdGroup>
              <Kbd>Esc</Kbd>
              <Kbd>Esc</Kbd>
            </KbdGroup>
            <span>to reset</span>
            <span className="footer-dot" aria-hidden="true">
              ·
            </span>
            <span>Runs entirely in your browser</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
