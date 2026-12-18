
# AGENTS.md — Electron Desktop Workbench

## 1. Mission
- All text, comments, and files (plan, task, etc.) must always be **in Egyptian Arabic**.
- Build a secure, maintainable Windows desktop workbench according to `Electron.Plan.PRD.md`.
- Treat this file, the PRD, and the supplied design rules as binding.
- Do not change a locked technology or version without a documented reason and explicit approval.

## 2. Frozen stack
- Electron MUST be `22.3.27`; do not upgrade to Electron 23 or newer.
- Development/build Node MUST be from `16.17.x`; runtime Node is Electron's embedded Node.
- React and React DOM MUST be `18.2.0`.
- Vite MUST be `4.5.14`, with renderer output targeting Chromium `108`.
- Tailwind CSS MUST be `3.4.17`; TypeScript MUST be `5.4.5`.
- `react-resizable-panels` MUST be `2.1.7`.
- Treat shadcn/ui as adapted source components; pin all dependent packages in the lockfile.
- Pin exact Realm and `@electron/rebuild` versions only after practical Electron/Node/`ia32`/`x64` qualification.
- Commit the lockfile; never use `latest` or floating dependency ranges.

## 3. Process boundaries
- Keep OS access, BrowserWindow management, IPC validation, and Realm in Electron Main.
- Expose only a narrow, typed, allowlisted API through Preload.
- Keep Node.js, filesystem, Realm, and raw Electron IPC unavailable to React Renderer.
- Exchange validated DTOs over IPC; never expose Realm objects or unrestricted capabilities.
- Use Node.js/Electron APIs; do not use Windows shell commands in application logic.

## 4. Screens and shell
- Implement explicit states for boot, environment check, terms, login, setup, workbench, and failure.
- Use `SpecialFlowLayout` for onboarding, `WorkbenchLayout` for the main app, and `AssistanceLayout` for help and dialogs.
- The workbench MUST provide a custom title area, sidebar toggle, content area, and bottom status bar.
- Keep OS/device checks behind a platform adapter and provide understandable incompatible-system errors.

## 5. Security and platform
- Set `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, and `webSecurity: true`.
- Load local production content with a restrictive CSP; deny unapproved navigation, popups, and permissions.
- Validate IPC sender, channel, payload, and authorization in Main.
- Do not store secrets in `localStorage`; do not create hardware fingerprints without approved privacy requirements.
- Build `ia32` and `x64` separately; rebuild every native add-on for each Electron target.
- Test `ia32` on compatible 32-bit or 64-bit Windows and `x64` on 64-bit Windows.
- A Realm `ia32` failure is a release blocker: escalate it; do not replace Realm or silently drop `ia32`.
- Document the security risk of the required legacy runtime; do not silently upgrade it.

## 6. Design-system contract
- Put `data-theme`, `data-style`, and `dir` on `<html>`.
- Consume visual and structural values through CSS tokens; component rules must not hardcode design values.
- Use `em`/`rem` only for lengths; prohibit `px` in authored and bundled application CSS.
- Use `hsl()`/`hsla()` only for colors; prohibit HEX, RGB/RGBA, and named colors.
- Use logical properties; prohibit physical `left`, `right`, `width`, and `height` declarations.
- Define all four structural themes and both color modes; set `--border-radius-full` to `624.9375em`.
- Load library remapping, tokens/theme matrices, browser reset, autofill, then HTML/component rules in that order.
- Disable Tailwind Preflight and remap its tokens before the custom reset; audit emitted CSS.
- Restore `:focus-visible` immediately after reset and restrict readonly autofill workarounds to explicit opt-in.
- Style native HTML5 elements and system components using the shared token system.

## 7. Interaction and accessibility
- Keep the theme dock in the logical bottom/end corner; provide toolbar semantics and `2.75em` minimum targets.
- Support keyboard navigation, `aria-pressed`, RTL/LTR, and persistence of non-sensitive preferences.
- Honor reduced motion; do not assume View Transitions API exists in Chromium 108.
- Treat circular reveal on Electron 22 as unresolved until a compatible implementation passes a prototype and approval.
- Meet WCAG AA contrast requirements in all eight theme/mode combinations; never communicate status by color alone.

## 8. Quality and release gates
- Run automated audits for units, colors, physical properties, cascade order, and compiled CSS.
- Test security boundaries, keyboard access, focus handling, dialogs, forms, and native-control limitations.
- Validate WCO and its fallback on supported Windows versions.
- Produce separate tested Windows artifacts for both architectures; preserve test evidence and dependency locks.
- Never conceal a compatibility failure, replace a mandated technology, or waive a release gate without approval.