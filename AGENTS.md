
# AGENTS.md — Electron Desktop Workbench

## 1. Mission
- All text, comments, and files (plan, task, etc.) must always be **in Egyptian Arabic**.
- Build a secure, maintainable cross-platform desktop workbench for Windows, macOS, and Linux according to `Electron.Plan.PRD.md`, [the support matrix](docs/platform-support-matrix.md), and the specs in `.specify/`.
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
- Pin exact Realm and `@electron/rebuild` versions only after practical Electron/Node qualification on every supported OS/architecture target, including Windows `ia32`/`x64`.
- Commit the lockfile; never use `latest` or floating dependency ranges.

## 3. Process boundaries
- Keep OS access, BrowserWindow management, IPC validation, and Realm in Electron Main.
- Expose only a narrow, typed, allowlisted API through Preload.
- Keep Node.js, filesystem, Realm, and raw Electron IPC unavailable to React Renderer.
- Exchange validated DTOs over IPC; never expose Realm objects or unrestricted capabilities.
- Use Node.js/Electron APIs; do not use operating-system shell commands in application logic.

## 4. Screens and shell
- Implement explicit states for boot, environment check, terms, login, setup, workbench, and failure.
- Use `SpecialFlowLayout` for onboarding, `WorkbenchLayout` for the main app, and `AssistanceLayout` for help and dialogs.
- The workbench MUST provide a custom title area, sidebar toggle, content area, and bottom status bar.
- Keep OS/device checks and OS-specific behavior behind a platform adapter; provide understandable unsupported-capability errors without claiming a feature succeeded when it did not.

## 5. Security and platform
- Set `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, and `webSecurity: true`.
- Load local production content with a restrictive CSP; deny unapproved navigation, popups, and permissions.
- Validate IPC sender, channel, payload, and authorization in Main.
- Do not store secrets in `localStorage`; do not create hardware fingerprints without approved privacy requirements.
- Keep [`docs/platform-support-matrix.md`](docs/platform-support-matrix.md) as the source of truth for approved OS/version/architecture/display-session/package targets and their evidence. Build and qualify every declared OS/architecture target separately; rebuild every native add-on for each Electron target. Windows `ia32` and `x64` remain mandatory targets.
- Test every supported OS/architecture combination. Test Linux X11 and Wayland sessions separately and record which capabilities are native, simulated, or unavailable.
- A Realm `ia32` failure is a release blocker: escalate it; do not replace Realm or silently drop `ia32`.
- A native dependency or required capability failure on any other declared release target must also be recorded as a blocker; do not silently remove that target.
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
- Validate window chrome (WCO where available and the approved fallback elsewhere) across every supported OS/display-session target.
- Produce separately tested artifacts for every declared OS/architecture target, including Windows `ia32` and `x64`; preserve test evidence and dependency locks.
- Never conceal a compatibility failure, replace a mandated technology, or waive a release gate without approval.

## 9. تحديث التقدم في الردود
- في نهاية كل رد متعلق بالمشروع، وضّح نسبة الإنجاز الحالية، وبعدها اذكر الخطوة التالية باختصار.
- احسب النسبة من المهام المكتملة `[x]` مقارنة بإجمالي المهام في ملفات `tasks.md` داخل `.specify/specs/`، وقرّبها لمنزلة عشرية واحدة.
- وضّح إن كانت النسبة مبنية على المهام فقط، وما تعتبرش العمل غير المتحقق منه مكتملًا.
