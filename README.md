# Crisis

A Node.js real-time crisis wargame engine, facilitator command console, and visual scenario authoring platform built with Express, Socket.IO, Leaflet, and SQLite.

---

## Key Capabilities

### 1. Real-Time Wargame Engine & Player Station (`/`)
* **Multi-Session Architecture:** Host multiple concurrent games with unique 4-digit Game IDs, role selection, and late-join facilitator approval.
* **Interactive Tactical Map:** Dark-mode Leaflet map with dynamic clustering, off-screen edge indicators, asset status inspection, and countdown timers for deployed assets.
* **Per-Player Event Outcome Messages (`outcomeMessages`):** Persistent, acknowledgeable toast notifications and a dedicated **Outcomes** history panel delivering role-targeted operational feedback (`info`, `success`, `warning`, `danger`), randomized text variants, and automatic role-fallback routing across `autoEffects`, decision options, manual actions, `randomEvents`, and `conditionalEffects`.
* **Rich Decision & Action Mechanics:**
  * **Timed Decisions:** Countdown decision tasks with automatic default option execution on expiry.
  * **Manual Actions:** Player-initiated actions with condition checks, one-time or repeatable availability, and single/multi-role approval workflows.
  * **Timed Asset Deployments (`deployAssets`):** Deploy assets to a custom state (e.g. `deployed`, `on_mission`) for a timed duration before automatically returning to their operational/return state.
  * **Conditional & Random Effects:** Pre-effect evaluated `conditionalEffects`, mutually exclusive weighted `randomEvents`, and condition-driven auto-triggered events (`autoTriggerOnConditions`).
  * **Scenario Variant Axes:** Facilitator-selectable campaign variants at lobby creation that dynamically modify starting scores, assets, and role briefings.
* **Display Role & Synthesized Audio:** Dedicated big-screen `display` station with Web Audio API synthesized sound alerts (`alert`, `klaxon`, `explosion`, `sonar`, `teletype`).
* **AI Intelligence Briefings:** Client-side WebLLM executive summaries and live intelligence updates with markdown formatting, acronym tooltips, and live facilitator ON/OFF toggling.

### 2. Facilitator Command Console (`/facilitator`)
* **Customizable Card Workspace:** Per-card width cycling (1 to 4 columns), drag-and-drop card reordering, and automatic layout persistence in `localStorage` with 1-click layout reset.
* **Interactive Event Explorer (Network & List Views):**
  * Visual directed node graph showing event dependencies, decision branches, manual actions, and live trigger status (`Triggered`, `Scheduled`, `Available`, `Locked`).
  * Floating zoom toolbar (`+`, `-`, `Fit`, percentage readout, default 70% zoom) and collapsible icon tabs for search and status/stage filtering.
* **Live Game Controls:** Pause/resume all game clocks (scheduled events, decision timers, and asset deployment timers), adjust operational scores, advance scenario stages, manage scheduled event queues, and reset a live game back to the lobby while preserving connected players.

### 3. Admin Console (`/admin`) & Visual Scenario Editor (`/editor`)
* **SQLite Scenario & Image Storage (`data/crisis.db`):**
  * Built-in scenarios auto-seed and auto-sync from `data/scenarios/<id>/scenario.js` on server startup when unmodified, with a 1-click **Sync All from Disk** button in the Admin Console.
  * Draft vs. Published workflow allowing live edits and isolated `[TEST]` sessions without disrupting active games.
  * Full `.zip` package import and export (bundling `scenario.json`, `guide.html`, `acronyms.json`, and custom images).
* **6-Step Visual Scenario Editor (`/editor`):**
  * Guided authoring for Overview & Map theatre presets, Roles & Variant Axes, Scores, Assets, an interactive node-graph Event & Outcome Canvas, and a live Validation & Test Runner.
  * Built-in Shared Image Library browser with tag filtering and upload deduplication.
* **Bug & Feedback System:** In-app bug reporter with local storage and optional live two-way GitHub Issues synchronization.

### 4. Built-in Scenarios Library
Includes 13 built-in scenarios (each with a dedicated HTML Facilitator Guide at `/scenarios/<id>/guide.html` and portable archive in `scenarios/<id>.zip`), including three flagship scenarios with full `outcomeMessages`, `deployAssets`, and `conditionalEffects` coverage:
* **Op Sovereign Sky: Air Power Doctrine** (`op_sovereign_sky`)
* **Falklands II: Southern Storm** (`falklands_2`)
* **UK Crisis: Russian Tensions** (`uk_crisis`)
* Plus *Caribbean Hurricane*, *Cuban Missile Crisis*, *D-Day: Operation Overlord*, *Eastern Front Breach*, *Global Pandemic*, *Independence Day*, *Mars Colony Rebellion*, *Metropolis Blackout*, *Project Icarus*, and *Tutorial Scenario*.

---

## Application Routes

| Route | Access | Description |
| :--- | :--- | :--- |
| `/` | Public | Player & Display station (join by 4-digit Game ID) |
| `/facilitator` | Admin Auth | Facilitator game creation, lobby, and live command console |
| `/admin` | Admin Auth | Scenario management, `.zip` import/export, Image Library, and Bug Reports |
| `/editor` | Admin Auth | 6-step Visual Scenario Editor and interactive node canvas |
| `/login` | Public | Admin & Facilitator authentication page |
| `/reset` (or `/reset.php`) | Protected | Server Reset & Recovery Console (refresh scenarios, reset password, rebuild DB) |
| `/scenarios/:id/guide.html` | Public | Dynamic HTML Facilitator Guide for any scenario |

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the server:
   ```bash
   node server.js
   ```
   The server runs on `http://localhost:3000` (configurable via `PORT`).

### Environment Variables (Optional)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | HTTP / Socket.IO listening port |
| `DB_PATH` | `data/crisis.db` | Custom path for the SQLite database file |
| `ADMIN_PASSWORD` | *(none)* | Automatically seeds/restores the `admin` password on startup |
| `RESET_SECRET` | *(none)* | Optional static secret key accepted by `/reset` (`/reset.php`) |
| `DEBUG_AI` | `false` | Enables verbose AI prompt debugging in client state |

---

## Documentation

- **[Data Schema Guide](schema.md)**: Complete specification for Scenarios, Events, Decisions, `outcomeMessages`, `deployAssets`, `conditionalEffects`, and AI Configurations.
- **[Agent Prompts](AGENT.md)**: Guidelines for AI agent behaviour and architectural conventions.
- **[Game Details](Details.md)**: Detailed explanations of game mechanics, design principles, and system architecture.
- **[Image Style Guide](IMAGE_STYLE_GUIDE.md)**: Standards for scenario imagery and assets.

---

## Testing, Scripts & Validation

- `npm test`: Runs the complete unit and integration test suite (`access-control`, `image-service`, `scenario-service`, `engine-actions`, `validate-scenarios`, `tidy-brief`, `flow-graph`, `facilitator-layout`, `bug-reports`, and `bug-reports-e2e`).
- `npm run set-admin`: Sets or updates the `admin` password via CLI (`scripts/set-admin-password.js`).
- `npm run reset-server`: Refreshes all built-in scenarios/images from disk, optionally rebuilds SQLite (`--rebuild`), and sets the admin password (`--password`).
- `npm run export-all`: Exports all scenarios from SQLite into standalone `scenarios/<id>.zip` archives.
- `npm run db:migrate`: Migrates legacy disk scenarios into SQLite.
- `npm run audit`: Runs the CSS/design token audit script.
- `npm run fallow:check`: Runs dead-code and duplication analysis.

*Always run `npm test` before committing scenario or engine changes to catch broken event IDs, invalid outcome roles, or schema errors.*

## Docker Deployment (Synology NAS)

This project automatically builds and publishes a pre-configured Docker image to the GitHub Container Registry. This means you do **not** need to download the source code files to run it!

### Prerequisites on Synology NAS
- Ensure **Container Manager** (DSM 7.2+) or **Docker** is installed via Package Center.

### Method 1: The "Zero-Download" GUI Method (Recommended)

You can run the server directly from the Synology interface without touching a single file:

1. Open **Container Manager** on your Synology NAS.
2. Go to the **Registry** tab.
3. In the search bar at the top right, search for: `ghcr.io/wrightjamie/crisis`
4. Select the image and click **Download** (choose the `latest` tag).
5. Once downloaded, go to the **Image** tab, select the image, and click **Run**.
6. **Network Settings**: Map local port `3000` to container port `3000`.
7. Click **Next** until done. The server will start automatically!

*(Note: The registry search requires that this GitHub repository is public or your NAS is authenticated to GHCR).*

### Method 2: Docker Compose (If you prefer compose files)

If you still want to use a `docker-compose.yml` file, you only need this snippet—no source code required:

```yaml
version: '3.8'
services:
  crisis:
    image: ghcr.io/wrightjamie/crisis:latest
    container_name: crisis_app
    ports:
      - "3000:3000"
    restart: unless-stopped
    environment:
      - NODE_ENV=production
```
Save that as `docker-compose.yml` on your NAS, and create a Project in Container Manager pointing to it.

### Updating the Application

If you used **Method 1**, go to the **Registry**, search for the image again, and download `latest`. Then go to the **Container** tab, right-click the container, and select **Action > Reset** to apply the new image.

If you used **Method 2**, go to the **Project** tab, select the project, and click **Action > Build**.

### Accessing the App
Once deployed, the server will be available on your local network at:
`http://<your_nas_ip>:3000`

---

## Setting or Resetting the Admin Password & Refreshing Server Data

The Admin panel (`/admin`) and Scenario Editor are protected by a hashed admin password stored in the SQLite database (`data/crisis.db`) and backed up locally in `data/.admin-auth.json` (gitignored so `git pull` never overwrites your password).

> **Persistence Tip:** Make sure `./data:/usr/src/app/data` is mounted as a volume in your container configuration so your password and scenario edits survive container updates and restarts.

### Method A: Web Reset & Recovery Console (`/reset` or `/reset.php`) — No Terminal Required

Navigate to **`http://<your_host>:3000/reset`** (or **`/reset.php`**) in your browser to:
1. **Refresh All Scenarios & Images from Disk:** Syncs all built-in `scenario.js` files, `outcomeMessages`, guides, and base images into SQLite without deleting custom scenarios.
2. **Reset Admin Password:** Updates your admin password and logs you in immediately.
3. **Full Database Rebuild & Reset:** Safely deletes `crisis.db`, `crisis.db-wal`, and `crisis.db-shm`, creates a clean SQLite database, and re-seeds all built-in scenarios and images in one click.

**How `/reset` is protected:**
* If you are already logged in (or on a fresh database with no password set yet), you can run any action directly.
* Otherwise, enter your **current admin password**, a configured `RESET_SECRET` / `ADMIN_PASSWORD` environment variable, or the **8-character One-Time Recovery Code** (`XXXX-XXXX`).
* Need a recovery code? Click **Log New Code** on `/reset` and check your container/server **Logs** tab (or `data/recovery-code.txt`) for the printed `🔐 CRISIS SERVER RECOVERY CODE`.

### Method B: One-Step CLI Reset & Sync (`npm run reset-server`)

From `/usr/src/app` in the Dockhand Terminal (or local project root):
```sh
node scripts/reset-server.js --rebuild --password 'YourNewPassword'
```
*(Omit `--rebuild` to refresh scenarios and update the password without wiping custom scenarios.)*

### Method C: Using Dockhand Terminal (`set-admin-password.js`)

1. Open **Dockhand** and navigate to **Containers**.
2. Select your running Crisis container (e.g. `crisis_app`).
3. Open the **Terminal** (Console / Exec) tab and connect with `/bin/sh`. You will land in `/usr/src/app` (if not, run `cd /usr/src/app`).
4. Run the password script directly (use single quotes if your password contains special characters):
   ```sh
   node scripts/set-admin-password.js --password 'YourNewPassword'
   ```
   *Or run interactively:*
   ```sh
   npm run set-admin
   ```
   Type your new password when prompted (`Enter new admin password:`) and press **Enter**.
5. Confirm you see:
   ```text
   ✅ Admin password updated successfully in SQLite database.
   ```
6. The new password takes effect **immediately** (no container restart required). Sign in at `http://<your_host>:3000/admin` with username `admin`.

#### Troubleshooting: `database disk image is malformed`

If setting the password fails with `database disk image is malformed`, the SQLite file or its WAL/SHM journal files on the mounted volume have fallen out of sync (often after an image update or unclean container stop). To recover cleanly:

1. From `/usr/src/app` in the Dockhand Terminal, remove the corrupted database and journal files:
   ```sh
   rm -f data/crisis.db data/crisis.db-wal data/crisis.db-shm
   ```
2. **Restart the container** in Dockhand. On startup, `server.js` automatically recreates a fresh `data/crisis.db` and re-seeds all built-in scenarios and guides.
3. Re-open the Dockhand Terminal (`/usr/src/app`) and re-run:
   ```sh
   node scripts/set-admin-password.js --password 'YourNewPassword'
   ```

### Using Docker CLI

```bash
docker exec -it crisis_app npm run set-admin
```

Or non-interactively:

```bash
docker exec crisis_app node scripts/set-admin-password.js --password "YourNewPassword"
```

### Local Development

From the project root:

```bash
npm run set-admin
```

