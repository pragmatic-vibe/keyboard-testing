"use client";

import { Command, EyeOff, Keyboard, LayoutGrid, Monitor } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { Kbd } from "@/components/ui/kbd";
import {
  LAYOUT_OPTIONS,
  STANDARD_OPTIONS,
  getLayoutKeyCount,
  type LayoutId,
  type LegendMode,
  type Standard,
} from "@/lib/layouts";

interface ControlToolbarProps {
  layoutId: LayoutId;
  standard: Standard;
  effectiveStandard: Standard;
  legendMode: LegendMode;
  isAppleLayout: boolean;
  onLayoutChange: (layoutId: LayoutId) => void;
  onStandardChange: (standard: Standard) => void;
  onLegendChange: (mode: LegendMode) => void;
}

export function ControlToolbar({
  layoutId,
  standard,
  effectiveStandard,
  legendMode,
  isAppleLayout,
  onLayoutChange,
  onStandardChange,
  onLegendChange,
}: ControlToolbarProps) {
  return (
    <section className="toolbar" aria-label="Keyboard layout controls">
      <div className="toolbar-group toolbar-group-layout">
        <span className="toolbar-label" id="layout-group-label">
          Layout
        </span>
        <Select
          value={layoutId}
          onValueChange={(value) => onLayoutChange(value as LayoutId)}
        >
          <SelectTrigger
            className="layout-select"
            aria-labelledby="layout-group-label"
          >
            <span className="layout-select-icon" aria-hidden="true">
              <LayoutGrid className="size-3.5" />
            </span>
            <SelectValue placeholder="Choose a layout" />
          </SelectTrigger>
          <SelectContent
            position="popper"
            align="start"
            sideOffset={6}
            className="layout-select-content"
          >
            {LAYOUT_OPTIONS.map((option) => (
              <SelectItem
                key={option.id}
                value={option.id}
                className="layout-select-item"
              >
                <span className="layout-option">
                  <span className="layout-option-badge">{option.percent}</span>
                  <span className="layout-option-name">
                    {option.name} — {getLayoutKeyCount(option.id, standard)}{" "}
                    keys
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator orientation="vertical" className="toolbar-separator" />

      <div className="toolbar-group">
        <span className="toolbar-label">Physical standard</span>
        <div className="flex items-center gap-2">
          <ToggleGroup
            type="single"
            value={effectiveStandard}
            onValueChange={(value) => {
              if (value) onStandardChange(value as Standard);
            }}
            variant="outline"
            size="sm"
            spacing={2}
            disabled={isAppleLayout}
            className="segmented"
            aria-label="Physical keyboard standard"
          >
            {STANDARD_OPTIONS.map((option) => (
              <ToggleGroupItem
                key={option.value}
                value={option.value}
                className="segmented-item"
                title={
                  isAppleLayout
                    ? "Apple keyboards have their own fixed ANSI-style layout"
                    : `${option.label} · ${option.region} — ${option.description}`
                }
              >
                {option.label}
                <span className="segmented-item-region">{option.region}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {isAppleLayout ? (
            <span className="toolbar-inline-hint">Fixed Apple layout</span>
          ) : null}
        </div>
      </div>

      <Separator orientation="vertical" className="toolbar-separator" />

      <div className="toolbar-group">
        <span className="toolbar-label">Keycap legends</span>
        <ToggleGroup
          type="single"
          value={
            isAppleLayout && legendMode !== "blank" ? "mac" : legendMode
          }
          onValueChange={(value) => {
            if (value) onLegendChange(value as LegendMode);
          }}
          variant="outline"
          size="sm"
          spacing={2}
          className="segmented"
          aria-label="Keycap legend style"
        >
          <ToggleGroupItem
            value="win"
            className="segmented-item"
            disabled={isAppleLayout}
            title={
              isAppleLayout
                ? "Apple keyboards always carry native macOS legends"
                : "Windows legends"
            }
          >
            <Monitor className="size-3.5" aria-hidden="true" />
            Win
          </ToggleGroupItem>
          <ToggleGroupItem
            value="mac"
            className="segmented-item"
            title="macOS legends — ⌘ command, ⌥ option, ⌃ control, ⇧ shift"
          >
            <Command className="size-3.5" aria-hidden="true" />
            macOS
          </ToggleGroupItem>
          <ToggleGroupItem
            value="blank"
            className="segmented-item"
            title="Blank keycaps — no legends"
          >
            <EyeOff className="size-3.5" aria-hidden="true" />
            Blank
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="toolbar-esc-hint">
        <Keyboard className="size-3.5" aria-hidden="true" />
        <span>Double-tap</span>
        <Kbd>Esc</Kbd>
        <Kbd>Esc</Kbd>
        <span>to reset</span>
      </div>
    </section>
  );
}
