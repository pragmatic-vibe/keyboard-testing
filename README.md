# KeyMark — Multi-Layout Mechanical Keyboard Tester

A local-first, zero-latency keyboard diagnostics bench built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui** and the native **Web Audio API**.

Every key is tracked by physical switch position (`event.code`), so the tester works regardless of the OS layout or IME — including Vietnamese Telex / VNI, Dvorak, AZERTY and remapped legends.

## Features

- **7 form factors:** 100% Full-Size (104 keys ANSI / 105 ISO / 109 JIS), 96% 1800 Compact (98 / 99 / 103), 80% TKL (87 / 88 / 92), 75% Compact (84 / 85 / 88), 65% Compact (68 / 69 / 72), 60% Compact (61 / 62 / 66) and the Apple MacBook / Magic Keyboard layout (78 keys, Touch ID, `fn`, `control`, `option`, `command`, half-height Up/Down arrows).
- **Physical standards:** ANSI (US), ISO (UK/EU — L-shaped Enter, short left Shift + `< > |` key) and JIS (Japanese — short Space flanked by 無変換 / 変換 / かな, ¥ + split Backspace, L-shaped Enter).
- **Three key states:** idle, currently pressed (orange glow + depress) and tested (latched mint tint).
- **NKRO diagnostics:** live simultaneous key count, live meter and session peak rollover.
- **Live event inspector:** raw `event.key`, `event.code`, legacy `event.keyCode`, `event.location` and keydown → keyup actuation time.
- **Chatter detector:** any second keydown under 50 ms apart flags the keycap and logs the event with its delta. Auto-repeat is ignored.
- **History ticker:** the last 20 keydowns in sequence, newest at the right.
- **Web Audio switch simulator:** synthesized Gentle Linear Yellow (default — soft, creamy thock), Clicky Blue, Tactile Brown and Linear Red profiles on both keydown and keyup, with toggle, profile selector and volume slider. No MP3s, no network requests.
- **Controls:** OS keycap legends (Windows / macOS `⌘ ⌥ ⌃ ⇧` / Blank), light/dark theme, one-click **Reset All Keys** and a double-`Esc` reset shortcut.
- **Browser shortcut guard:** `Tab`, `Alt`, `F1–F12`, `Space`, arrows and `ContextMenu` (plus normal modifier chords) are cancelled while testing so focus never jumps and the page never scrolls. Open dialogs and selects keep native keyboard behaviour.

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export -> ./out
npm run lint
npm run typecheck
```

## Testing your keyboard, step by step

1. **Match the tester to your keyboard.** Use the toolbar to select the form factor you own (100% down to 60%, or the MacBook / Magic Keyboard layout), the physical standard printed on your keycaps (ANSI / ISO / JIS), and the legend style you prefer (Windows, macOS, or blank).
2. **Press every key once.** Each press lights the on-screen keycap orange while held; once tested, the keycap keeps a mint tint, so you can see at a glance which keys you have covered and which are left. Keys are tracked by physical *position* (`event.code`), so this works whatever language layout your OS is set to.
3. **Watch the live readings while you press.** The inspector shows the raw `key`/`code` values, the NKRO card counts how many keys register at the same time (hold several down together and try your usual shortcuts), and any key that fires again within 50 ms is flagged as possible chatter in the log.
4. **Listen (optional).** Turn the switch-sound simulator on and pick a profile (Gentle Linear Yellow by default, Clicky Blue, Tactile Brown, or Linear Red) — every press and release plays a synthesized click/thock.
5. **Reset and repeat.** Use **Reset All Keys** (or double-tap `Esc`) to clear the tested tint and start a fresh pass.

## FAQ / limitations

- **A key (or shortcut) seems to do nothing.** Some OS/browser shortcuts can never be intercepted by a web page (for example `⌘W`, `⌘Q` or `Ctrl+W`) — the browser acts on them before any page sees them. This is a browser/OS limit, not a keyboard fault.
- **Why does the MacBook layout show fewer testable keys than physical keys?** `fn` and Touch ID are reserved by the hardware/OS and are excluded from coverage (76 testable of 78 keys).
- **Does my typing leave this tab/device?** No. Key state, NKRO counts, chatter detection and synthesized sounds all happen locally in the browser.
- **On my phone the keyboard looks cut off.** By design: on narrow screens the chassis scrolls horizontally inside its own area so the page itself never overflows.

## Deploy (Cloudflare Pages)

The app is a fully static export (`output: "export"` → `out/`), so it deploys directly to Cloudflare Pages.

- **Pages project:** `keymark-keyboard-testing` → <https://keymark-keyboard-testing.pages.dev>
- **Config:** `wrangler.jsonc` (`pages_build_output_dir: "./out"`)
- **Manual deploy:** `npm run deploy` (build + `wrangler pages deploy out --project-name=keymark-keyboard-testing --branch=main`; requires `wrangler login` or `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`)
- **CI deploy:** `.github/workflows/deploy.yml` runs typecheck, lint and build on every push / PR, then deploys `main` to Cloudflare Pages when the repository secret `CLOUDFLARE_API_TOKEN` (Cloudflare Pages: Edit) is present. The account ID is configured for the workflow and can be overridden with the `CLOUDFLARE_ACCOUNT_ID` secret.

## Project layout

```text
src/
├── app/
│   ├── globals.css              # theme tokens, keycap/chassis CSS, responsive rules
│   ├── layout.tsx               # fonts, metadata, no-flash theme script, TooltipProvider
│   └── page.tsx
├── components/
│   ├── keyboard-tester.tsx      # client orchestrator + header controls
│   ├── control-toolbar.tsx       # shadcn Select + ToggleGroups
│   ├── keyboard-stage.tsx        # stage, chassis, legend, history ticker
│   ├── keycap.tsx               # keycap renderer + SVG ISO L-Enter shape
│   ├── telemetry-deck.tsx        # 3 shadcn Cards: inspector, NKRO/coverage, chatter log
│   ├── help-dialog.tsx          # shadcn Dialog + Tabs + Kbd guide
│   └── ui/                      # official shadcn/ui components (Radix base)
├── hooks/
│   └── use-keyboard-test.ts      # global key engine, NKRO, chatter, Web Audio hooks
└── lib/
    ├── layouts.ts               # declarative layout schema + ANSI/ISO/JIS/Mac builders
    ├── audio.ts                 # Web Audio switch synthesizer
    ├── keyboard.ts              # event/legend formatting helpers + thresholds
    └── utils.ts
```

### Adding or tweaking a layout

`src/lib/layouts.ts` is the single source of truth. Each key is declared as a small cell (`code`, Win/Mac primary + secondary + shifted legends, width/height in `u`, tone) and positioned in keyboard units. `buildLayout(id, standard)` returns the final `{ width, height, keys }` grid consumed by `Keycap`/`KeyboardStage`; no rendering logic is duplicated per layout.

## shadcn/ui components

Installed from the official `@shadcn` registry through the shadcn MCP tooling (CLI 4.24.1, `radix-nova` style):

`Button`, `Badge`, `Card`, `Select`, `Tabs`, `ToggleGroup`, `Toggle`, `Switch`, `Tooltip`, `Slider`, `Dialog`, `Separator`, `Kbd`.

## Notes

- All processing stays in the browser tab.
- Some OS-level shortcuts (for example `⌘W`, `⌘Q`, `Ctrl+W`) cannot be cancelled by any web page.
- On the MacBook layout, `fn` and `Touch ID` are hardware/OS-reserved and therefore excluded from the coverage denominator (`76` testable keys out of `78`).
- On narrow phones the chassis stays inside an internal horizontal scroller so the page itself never overflows; desktop layouts scale smoothly from their 1u grid.
