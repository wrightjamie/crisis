# Crisis Wargame – Agent Reference

## Core Concept

A real-time, multi-session crisis simulation and visual scenario authoring platform with:

* Role-based player stations and a dedicated `display` wall screen
* Shared Leaflet tactical map with clustering, asset states, and timed asset deployments (`deployAssets`)
* Data-driven events (`eventTemplates[]`) → decision tasks & manual actions → effects & per-player `outcomeMessages`
* SQLite persistence (`data/crisis.db`) for scenarios (published + draft), shared images, and admin authentication

---

## Tech Stack

* **Backend:** Node.js + Express (`server.js`)
* **Real-Time:** Socket.IO (`src/socket.js`, `src/engine.js`, `src/game-manager.js`)
* **Database:** SQLite via `better-sqlite3` (`src/db/database.js`, `src/db/scenario-service.js`, `src/db/image-service.js`)
* **Auth & Recovery:** Scrypt password hashing + session tokens + one-time recovery codes (`src/auth/access-control.js`)
* **Frontend:** Vanilla JS + CSS Custom Properties (`public/css/tokens.css`, `public/css/style.css`) + Leaflet maps + WebLLM client-side AI briefings

---

## Application Routes

* `/?game=<4-digit-id>` – Player & `display` station (`public/index.html`, `public/js/client.js`)
* `/facilitator` – Auth-protected Facilitator hub & live command console (`public/facilitator.html`, `public/js/facilitator.js`, `public/js/scenario-explorer.js`, `public/js/facilitator-layout.js`)
* `/admin` – Auth-protected Scenario & Image Library manager (`public/admin.html`, `public/js/admin.js`)
* `/editor` – Auth-protected 6-step Visual Scenario Editor & node canvas (`public/editor.html`, `public/js/editor.js`, `public/js/editor-canvas.js`)
* `/login` – Admin & Facilitator login (`public/login.html`)
* `/reset` (alias `/reset.php`) – Protected Server Reset & Recovery Console (`public/reset.html`)
* `/elements` – Canonical UI Component & Token Catalog (`public/elements.html`)
* `/scenarios/:id/guide.html` – Dynamic HTML Facilitator Guide served from SQLite/disk

---

## Data-Driven Engine Architecture

Always consult **[schema.md](schema.md)** for the full specification of Scenario objects, REST endpoints, and Socket.IO events. Key architectural rules:

1. **Unified `eventTemplates[]`:** Both facilitator/scheduled events and player-initiated Manual Actions (`isManualAction: true`) live inside `scenario.eventTemplates[]` (there is no separate top-level `manualActions` array in stored scenario files).
2. **Canonical Opening Event:** Every multi-node scenario designates a single `isOpeningEvent: true` root node, validated by `src/validate-scenarios.js` and `public/js/flow-graph.js` for graph reachability.
3. **Rich Effects Pipeline (`applyEffects`):**
   * Evaluates `conditionalEffects` against **pre-effect** game state before applying base score/asset changes.
   * Supports `scores`, `unlockEvents`, `assetStateChanges`, `deployAssets` (pause-aware timed deployments), `revealAssets`, `hideAssets`, `assetVisibilityChanges`, `triggerEvents`, mutually exclusive `randomEvents`, and per-role `outcomeMessages` (persistent acknowledgeable toasts + Outcomes panel).
   * Evaluates `autoTriggerOnConditions: true` events automatically after state changes.
4. **Built-in Scenarios Sync:** Factory definitions live in `data/scenarios/<id>/scenario.js` (with `guide.html`) and auto-sync into `data/crisis.db` on startup when unmodified (`ensureCoreScenariosSeeded`).

---

## UI Design System & Styling Rules

To prevent style duplication, visual inconsistency, and CSS bloat, all AI agents modifying or generating UI code MUST follow these rules:

1. **Single Source of Truth:**
   - Design tokens: `public/css/tokens.css`
   - Component classes & utilities: `public/css/style.css`
   - Canonical component catalog: `public/elements.html`

2. **No Ad-Hoc CSS or Inline Styles:**
   - NEVER add ad-hoc `<style>` tags or inline `style="..."` attributes to HTML or JS files.
   - NEVER create new CSS classes in `style.css` if an existing component class or utility combination (`.d-flex`, `.flex-col`, `.gap-sm`, `.mt-md`, `.btn-*`, `.form-control`) can achieve the layout.

3. **Color & Status Discipline:**
   - NEVER use hardcoded hex, RGB, or HSL color literals in stylesheets or templates.
   - Always reference CSS custom properties: `var(--bg-primary)`, `var(--text-secondary)`, `var(--accent-blue)`, etc.
   - Always use the 1–5 status tokens (`var(--status-1)` to `var(--status-5)` or `.bg-status-1`) for all status indicators.

4. **Component Reuse:**
   - Before writing any new UI markup, inspect `public/elements.html` and copy the canonical HTML structure for that element type (buttons, cards, forms, dialogs, badges).

5. **Maintaining the Library:**
   - If a genuinely new UI component or utility is approved and added, the agent MUST update `public/elements.html` to document and display the new element.

---

## Pre-Feature Quality Gate (Fallow Review)

To maintain code health and avoid accumulating structural debt, the AI Agent and developers MUST follow this quality review protocol:

1. **Pre-Feature Assessment:**
   - Before planning or building any major new feature, run:
     ```bash
     npm run fallow:check
     ```
     (or `npx fallow dead-code && npx fallow dupes`).
   - Also run the test suite to ensure a clean starting state:
     ```bash
     npm test
     ```
   - Verify that there are **0 dead-code issues** and **0 duplicate clone groups**. If any pre-existing issues or regressions exist, resolve them before layering new code on top.

2. **During & Post-Feature Verification:**
   - Run `npx fallow audit` to review files changed on the branch against `main`. Ensure no new dead code, duplicate code blocks, or unnecessary complexity were introduced.
   - Run `npx fallow` to confirm the full codebase remains clean and maintainability scores stay above 90.

---

## Agent Git Workflow Rules

When making changes to this codebase, the AI Agent must follow this Git workflow strictly:
1. **Pre-Planning Commits:** Before starting any new Implementation Plan or research phase, check `git status` and commit any outstanding changes on the current branch.
2. **Use Branches:** Always create and switch to a new branch (`git checkout -b feature/description`) *before* writing any code for a new feature or task. Do not work directly on `main`.
3. **Post-Execution Commits & Versioning:** Immediately upon completing the Verification phase of an implementation plan, commit all modified files and merge the feature branch back into `main`. Before committing/merging the final release on `main`:
   - Decide (or ask the user if ambiguous) whether the change is a `patch` (`0.0.x`), `minor` / point (`0.x.0`), or `major` (`x.0.0`) release (or `none` to refresh the build timestamp without bumping the version).
   - Run `node scripts/release.js <patch|minor|major|none> "<concise summary>" --stage` so `package.json`, `package-lock.json`, `src/version.json`, and `CHANGELOG.md` stay synchronized, and create a matching Git tag (`git tag vX.Y.Z`) for version bumps.
   - Note: `.githooks/pre-commit` and `.githooks/pre-merge-commit` interactively prompt humans committing on `main`. Inside sandboxed Windows shells that block MSYS2 `sh.exe`, pass `--no-verify` to `git commit` / `git merge` after running `scripts/release.js`.
4. **Maintain TODO.md:** Always review and update `TODO.md` when tasks are completed, reprioritized, or skipped. Include the `TODO.md` updates in the feature commit.
