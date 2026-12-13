---
name: command-palette
description: Wrikka Command Palette — Raycast-style global launcher (floating NSH panel, fuzzy commands + file index) over the palette-native nshm crate in ext/
related:
  - follow-agents-md
  - follow-monorepo
---

# AGENTS.md — apps/command-palette

## Goal

Standalone NSH (nsh.dev) command palette — a floating panel window with a
global hotkey (`mod+shift+k`), fuzzy-ranked commands and a file index.
Replaces the deleted gpui `apps/command-palette` (No.51 prune) as a fresh
NSH build; the desktop's own `mod+k` palette stays untouched.

## Scope

- TSX app: `nsh.json` (`com.wrikka.command-palette`, capabilities
  `application` + `windows` only — no webview/network), `App.tsx`
  (`<Window kind="panel" level="floating" closeOnBlur taskbar={false}>`),
  `src/` in clean vertical slices: `domain/` (pure types — `Command`
  contract ported from `packages/shared`), `infra/` (registry signal,
  file-index cache, `PaletteNative.request` bridge), `shared/` (theme +
  leaf UI), `config/` (built-in commands, window ops, hotkeys),
  `presentation/` (Palette + ranked entries)
- Rust core: `ext/palette-native/` (`palette-native` crate,
  `[workspace]`-isolated, `nsh-core` dep) — routes `sys.info`,
  `proc.spawn`, `open.url`, `file.index`
- File index: `ignore::WalkBuilder` (respects .gitignore/hidden), depth
  12, cap 30k paths; roots = home dir + `Storage` `palette.roots`
  (`;`/`,` separated) + optional `palette.home` override; "Rebuild File
  Index" command re-walks
- Launch: `nsh dev` / `nsh package` in this directory

## Architecture

- `src/config/window.ts` — single panel window lifecycle: `openPalette`
  (focus-or-open), `closePalette`, `togglePalette`, centered anchor via
  `displays()`; `closeOnBlur` dismisses, global hotkey reopens
- `src/presentation/palette-data.ts` — ranked merge of command entries
  (recency-boosted) + file hits (top 12) + "Search the web" fallback;
  every accepted entry closes the window before running
- `ext/palette-native/src/routes.rs` — route dispatch; `open.url` shells
  out to `cmd /C start` / `open` / `xdg-open`; `proc.spawn` is detached
  (no console — TUI CLIs need the user's shell)

## Rules

- Every source file stays under the 250-line cap; verify with `nsh check`.
- The `Command` type mirrors `packages/shared` `domain/types/command.ts`
  — keep field names aligned so a future shared-contract port stays cheap.
- Do not add webview/network capabilities without a real need; v1 is
  local-only by design.
- File search is name/path substring scoring client-side — content
  search (ripgrep/tgrep-server) is a deliberate phase-2 decision, not a
  v1 gap to patch silently.

## Known gaps

- No clipboard history, snippets, quicklinks, window management, or AI —
  Raycast parity items deferred (see bench notes).
- No desktop-store bridge: the palette cannot see browser tabs,
  bookmarks, or history — cross-process IPC is undesigned.
- `Run <cli>` commands spawn detached; TUI CLIs (`git`, `notes`, …)
  won't show output without a terminal — spawn-through-shell is future
  work.
- `Window` component props (`kind`, `level`, `closeOnBlur`, `taskbar`,
  `defaultSize`) are assumed to mirror `Window.open` options — verify
  against the nsh version in use; `defaultPosition` centering lives in
  `window.ts` for `Window.open` paths only.

## Expected Outcome

- `nsh check` clean; `cargo check --manifest-path
  ext/palette-native/Cargo.toml` green.
- `mod+shift+k` toggles the floating palette from any app; blur/Escape
  closes; commands and file hits execute.
