"use client";

import {
  CircleHelp,
  Command,
  Gauge,
  Keyboard,
  RotateCcw,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { SWITCH_PROFILES } from "@/lib/audio";

const QUICK_START_STEPS = [
  {
    icon: Keyboard,
    title: "Start typing anywhere",
    copy: "Every physical switch lights up the moment it is pressed. Verified keys stay latched in soft mint so you can see what is left to test.",
  },
  {
    icon: Command,
    title: "Pick your layout",
    copy: "Choose a form factor, then switch between ANSI, ISO and JIS. The keyboard reflows instantly — switch count and coverage update with it.",
  },
  {
    icon: Gauge,
    title: "Probe rollover & chatter",
    copy: "Hold several keys at once to measure live NKRO. Rapid double-fires under 50 ms flag the keycap and appear in the chatter log.",
  },
  {
    icon: RotateCcw,
    title: "Reset when you are done",
    copy: "Press Reset keys or double-tap Esc to clear latched keys, history, chatter flags and peak NKRO without touching your layout or sound setup.",
  },
];

export function HelpDialog() {
  return (
    <Dialog>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="header-icon-button"
              aria-label="Open guide and shortcuts"
            >
              <CircleHelp className="size-4" />
            </Button>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={8}>
          Guide &amp; shortcuts
        </TooltipContent>
      </Tooltip>

      <DialogContent className="help-dialog" showCloseButton={false}>
        <DialogHeader className="help-dialog-header">
          <div className="flex items-start gap-3">
            <span className="help-dialog-mark" aria-hidden="true">
              <Keyboard className="size-5" />
            </span>
            <div className="min-w-0 pr-2">
              <DialogTitle>How KeyMark works</DialogTitle>
              <DialogDescription className="mt-1">
                A local-first bench for checking every switch on your keyboard.
                Nothing leaves this browser tab.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Separator />

        <Tabs defaultValue="start" className="help-tabs">
          <div className="help-tabs-bar">
            <TabsList className="help-tabs-list">
              <TabsTrigger value="start">Quick start</TabsTrigger>
              <TabsTrigger value="shortcuts">Shortcuts</TabsTrigger>
              <TabsTrigger value="sound">Sound</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="start" className="help-tab-panel">
            <ol className="help-step-list">
              {QUICK_START_STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <li key={step.title} className="help-step">
                    <span className="help-step-number" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="help-step-body">
                      <span className="help-step-title">
                        <Icon className="size-3.5" aria-hidden="true" />
                        {step.title}
                      </span>
                      <span className="help-step-copy">{step.copy}</span>
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="help-callout">
              <strong>Why event.code?</strong> Keys are identified by physical
              switch position, not by the character your OS layout or IME
              produces. Vietnamese Telex / VNI, Dvorak and remapped legends all
              register against the same physical key.
            </div>

            <div className="help-callout help-callout-muted">
              <strong>Apple layout note:</strong> the <Kbd>fn</Kbd> and{" "}
              <Kbd>Touch ID</Kbd> keys are shown for hardware accuracy but are
              reserved by the OS, so they are excluded from the coverage
              denominator.
            </div>
          </TabsContent>

          <TabsContent value="shortcuts" className="help-tab-panel">
            <ul className="help-shortcut-list">
              <li className="help-shortcut-row">
                <span className="help-shortcut-label">Reset all keys</span>
                <KbdGroup>
                  <Kbd>Esc</Kbd>
                  <span className="text-xs text-muted-foreground">then</span>
                  <Kbd>Esc</Kbd>
                  <span className="ml-1 text-[11px] text-muted-foreground">
                    within 550 ms
                  </span>
                </KbdGroup>
              </li>
              <li className="help-shortcut-row">
                <span className="help-shortcut-label">Navigation keys</span>
                <KbdGroup>
                  <Kbd>Tab</Kbd>
                  <Kbd>Space</Kbd>
                  <Kbd>↑</Kbd>
                  <Kbd>←</Kbd>
                  <Kbd>↓</Kbd>
                  <Kbd>→</Kbd>
                </KbdGroup>
              </li>
              <li className="help-shortcut-row">
                <span className="help-shortcut-label">System function row</span>
                <KbdGroup>
                  <Kbd>F1</Kbd>
                  <span className="text-xs text-muted-foreground">…</span>
                  <Kbd>F12</Kbd>
                  <Kbd>Alt</Kbd>
                  <Kbd>Menu</Kbd>
                </KbdGroup>
              </li>
              <li className="help-shortcut-row">
                <span className="help-shortcut-label">Close a dialog</span>
                <KbdGroup>
                  <Kbd>Esc</Kbd>
                </KbdGroup>
              </li>
            </ul>

            <p className="help-shortcut-note">
              While you are testing, browser defaults for{" "}
              <code>Tab</code>, <code>Alt</code>, <code>F1–F12</code>,{" "}
              <code>Space</code>, arrow keys and <code>ContextMenu</code> are
              cancelled so focus never jumps and the page never scrolls.
              Selects and dialogs keep their native keyboard controls until
              closed.
            </p>

            <div className="help-callout help-callout-muted">
              <strong>Hard limit:</strong> a few OS-level combinations such as{" "}
              <Kbd>⌘W</Kbd>, <Kbd>⌘Q</Kbd> or <Kbd>Ctrl</Kbd>+<Kbd>W</Kbd>{" "}
              cannot be intercepted by any web page. Single keys and normal
              modifier chords are captured without issue.
            </div>
          </TabsContent>

          <TabsContent value="sound" className="help-tab-panel">
            <p className="help-sound-intro">
              <Volume2 className="size-4 text-primary" aria-hidden="true" />
              Switch sounds are synthesized on the fly with the native Web Audio
              API — no MP3s, no loading delay. Toggle them on in the header and
              drag the volume slider to taste.
            </p>

            <ul className="help-sound-list">
              {SWITCH_PROFILES.map((profile) => (
                <li key={profile.id} className="help-sound-row">
                  <span
                    className={`help-sound-dot ${profile.dotClass}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="help-sound-name">
                      {profile.name}
                      <span className="help-sound-family">
                        {profile.family}
                      </span>
                    </p>
                    <p className="help-sound-copy">{profile.description}</p>
                  </div>
                </li>
              ))}
            </ul>

            <p className="help-shortcut-note">
              Both keydown and keyup are voiced separately for every switch.
              Rapid chords pass through a gentle limiter so NKRO tests stay
              punchy instead of clipping.
            </p>
          </TabsContent>
        </Tabs>

        <DialogFooter className="help-dialog-footer">
          <span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex">
            <Kbd>Esc</Kbd>
            closes this guide
          </span>
          <DialogClose asChild>
            <Button size="sm" className="min-w-28">
              Back to testing
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
