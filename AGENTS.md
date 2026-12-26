<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# keyboard-test — KeyMark

Canonical context: `../AGENTS.md` (keyboard-test section). Authoritative detail: `README.md` here.

- **Purpose:** local-first mechanical keyboard diagnostics bench. Tracks `event.code` (physical position), so it works across OS layouts/IMEs.
- **Entry:** `src/app/page.tsx` → `src/components/keyboard-tester.tsx` (orchestrator), `control-toolbar.tsx`, `keyboard-stage.tsx`, `keycap.tsx`, `telemetry-deck.tsx`, `help-dialog.tsx`.
- **Single sources of truth:** `src/lib/layouts.ts` (7 form factors × ANSI/ISO/JIS + MacBook layout — add/edit layouts there), `src/hooks/use-keyboard-test.ts` (NKRO, <50 ms chatter detection, 20-entry history), `src/lib/audio.ts` (4 synthesized switch profiles, no MP3s), `src/lib/keyboard.ts` (thresholds/constants).
- **Stack:** Next 16.5.2, Tailwind v4, shadcn/ui (radix-nova). npm.
- **Commands:** `npm install; npm run dev; npm run build; npm run lint; npm run typecheck; npm run deploy` (build + Pages `keymark-keyboard-testing`). CI `.github/workflows/deploy.yml`; secret names only (`CLOUDFLARE_API_TOKEN`, optional `CLOUDFLARE_ACCOUNT_ID`). No automated tests.
