# UK Crisis Wargame - Data Schema & Capabilities Guide

This document outlines both the high-level operational capabilities of the Crisis Wargame engine and the detailed JSON schema used to build scenarios, events, decisions, and assets in `data/scenarios/*/scenario.js`.

---

## 1. Overview: What Can Be Achieved With This Engine

The Crisis Wargame engine is a real-time, multi-role strategic crisis and wargaming platform. Built for civil contingency teams, defense colleges, secondary students (14+), and crisis simulation facilitators, it balances accessible mechanics with profound geopolitical, military, and institutional realism.

Unlike traditional linear simulations or static branching games, this engine provides an asynchronous, reactive sandbox driven by eight core gameplay pillars:

### I. Asymmetric Information & Departmental Roleplay
- **Separate Station Consoles**: Participants log in to dedicated stations (e.g., `defence`, `foreign`, `home`, `treasury`, `intelligence`, `media`).
- **Targeted Intelligence (Fog of War)**: Using `roleDescriptions`, `visibleTo`, and `hiddenFrom`, the Defence team can receive tactical military reconnaissance that the Foreign Office or Media cannot see.
- **Role Fallbacks**: When running exercises with smaller groups, `roleFallbacks` ensure tasks assigned to absent roles seamlessly route to an active player.

### II. Dynamic Reconnaissance & The "Sensor-to-Shooter" Loop
- **Hidden Adversary Assets**: Mobile surface-to-air missile batteries, submerged hostile submarines, clandestine sabotage cells, or naval task forces can start concealed (`hidden: true`).
- **Dynamic Discovery**: Players must coordinate intelligence, surveillance, and reconnaissance (ISR) flights or sonar sweeps to detect threats. Decisions and auto-effects use `revealAssets` to drop them onto the live tactical map.
- **Visibility-Gated Decisions**: Decision options or manual actions can require `visibleAssets: ['asset_id']`. Strike wings cannot target enemy missile sites or submarines until ISR teams have verified their coordinates.
- **Camouflage & Submersion**: Assets can disappear again via `hideAssets` or `assetVisibilityChanges` if enemy forces deploy deception or slip away.

### III. Inter-Agency Governance & Institutional Friction
- **Cabinet / COBR Approvals**: Players do not merely react to incoming emergencies; they can launch proactive initiatives from the "Actions" menu (nodes inside `eventTemplates[]` flagged with `isManualAction: true`).
- **Multi-Ministerial Sign-Off**: High-stakes initiatives (e.g., cyber counter-offensives, military mobilisations, secret diplomatic backchannels) can require authorization via `requiresApprovalFrom`. If the Foreign Office requests an allied strike, Defence or the Cabinet must approve or veto.
- **Contradictory Pressures**: Every choice carries trade-offs tracked across multi-dimensional metrics (e.g., `military_escalation`, `civilian_stability`, `allied_trust`, `national_budget`).

### IV. Atmospheric Immersion & The Command Wall COP
- **The Display Terminal**: A station logged in as `role: 'display'` functions as the central Command Operations Center wall display, rendering the full operational picture.
- **Sound Alerts**: Web Audio API synthesis produces distinctive acoustic cues without external audio dependencies:
  - `klaxon`: Emergency air-raid sirens and fast-jet intercept scrambles.
  - `explosion`: Deep rumbling explosions for airstrikes, missile impacts, and drone attacks.
  - `sonar`: Submarine active acoustic pings for maritime/underwater incidents.
  - `teletype`: High-tempo mechanical ticker clicks for breaking intelligence flashes and cyber dispatches.
  - `alert`: Dual-tone operational chime for standard event arrivals.
- **Room Management**: Audio plays **only** on the display terminal, keeping player desks quiet, and includes an on-screen mute/unmute toggle.

### V. Timed Injects & Operational Pressure
- **Ticking Clocks**: Decision tasks can carry a `timeLimitMs` countdown.
- **Default Standing Orders**: If the crisis team is paralyzed by debate and the clock runs out, `defaultOptionId` fires automatically (e.g., local commanders follow default rules of engagement), penalizing indecision.

### VI. Multi-Stage Pacing & Facilitator Control
- **Narrative Arc**: Scenarios progress through defined `stages` (e.g., *Stage 1: Tension & Reconnaissance* $\rightarrow$ *Stage 2: Skirmishes & Cyber War* $\rightarrow$ *Stage 3: Kinetic Climax* $\rightarrow$ *Stage 4: Ceasefire & Termination*).
- **Facilitator Oversight**: The Facilitator console displays upcoming events, stage gates, prerequisites, and condition warnings (e.g., alerting why an event is waiting for a score or revealed asset), allowing manual injects or auto-scheduled delivery.

### VII. Infinite Replayability via Variant Axes
- **Shifting Starting Baselines**: Every run can explore different geopolitical realities. `variantAxes` stack initial modifiers to scores, briefings, and asset locations (e.g., US isolationism vs forward posture, stable domestic economy vs cost-of-living crisis, carrier fleet deployed abroad vs in home waters).

### VIII. Generative AI Intelligence Briefings
- **Living SITREPs**: Integrated with Google Gemini models, `aiConfig` analyzes current scores, recent decisions, and role context to generate classified intelligence briefings on demand for each role, summarizing the evolving state of the crisis.

---

## 2. Common Scenario Design Patterns & Recipes

### Pattern 1: The ISR / Recon-to-Strike Chain
1. Define a hostile asset in `scenario.assets` with `hidden: true`:
   ```javascript
   { id: "a_enemy_sam", name: "Mobile SAM Battery", location: [35.2, 35.8], state: "operational", hidden: true }
   ```
2. Present a recon event where players choose to fly an ISR aircraft:
   ```javascript
   // In decision option effects:
   effects: {
       revealAssets: ["a_enemy_sam"],
       scores: { situational_awareness: 2 }
   }
   ```
3. Restrict the airstrike option so it can only be selected once the target has been spotted:
   ```javascript
   // In strike decision option:
   conditions: {
       visibleAssets: ["a_enemy_sam"]
   },
   effects: {
       assetStateChanges: { "a_enemy_sam": "destroyed" },
       scores: { air_control: 2 }
   }
   ```

### Pattern 2: Inter-Agency Authorization Loop
A minister initiates a bold policy, but needs Cabinet sign-off (defined inside `eventTemplates[]` with `isManualAction: true`):
```javascript
{
    id: "act_special_forces",
    name: "Deploy Special Forces on Covert Raid",
    isManualAction: true,
    initiator: ["defence"],
    requiresApprovalFrom: "foreign", // Foreign Office must weigh diplomatic blowback
    effects: {
        scores: { military_readiness: 2, uk_russia: -2 }
    }
}
```

### Pattern 3: Escalation Threshold Injects (Score / Asset Auto-Triggers)
Events can fire automatically as soon as score thresholds or asset states are satisfied (`autoTriggerOnConditions: true`), or wait for facilitator delivery when `autoTriggerOnConditions` is omitted/false:
```javascript
{
    id: "ev_kinetic_strike",
    name: "Cruise Missile Strike on Logistics Hub",
    sound: "explosion",
    autoTriggerOnConditions: true,
    conditions: {
        minScores: { military_escalation: 4 },
        assetStates: { "a_logistics_hub": "operational" },
        visibleAssets: ["a_rus_sub_faslane"]
    }
}
```

---

## 3. Scenario Object Reference
The top-level object representing a fully playable module.

```javascript
{
    id: "string",             // Unique identifier (e.g., 'uk_crisis')
    name: "string",           // Display name
    version: "string",        // (Optional) Semantic version string (e.g., '2.0.0')
    description: "string",    // Short summary shown on the Facilitator holding screen
    guideUrl: "string",       // (Optional) Path to HTML Facilitator Guide (e.g., '/scenarios/uk_crisis/guide.html')
    mapConfig: {
        center: [lat, lng],   // Leaflet map center coordinates [Number, Number]
        zoom: number          // Initial zoom level (1-19)
    },
    roles: ["string"],        // Array of station IDs (e.g., 'home', 'defence', 'display'). 'display' and 'facilitator' are implicitly supported.
    roleNames: {              // Optional friendly names for roles
        "role_id": "string"
    },
    minUsers: number,         // Minimum human players required (e.g., 2)
    maxUsers: number,         // (Optional) Maximum human players supported
    mandatoryRoles: ["string"], // Array of role IDs that are essential for this scenario
    roleFallbacks: {          // Fallback array in case a role's specific decision task or outcome lacks an active player
        "role_id": ["fallback_role_1", "fallback_role_2"]
    },
    acronyms: {               // (Optional) Glossary map automatically rendered as interactive tooltips in UI text
        "ACRONYM": "Expanded definition"
    },
    canvasLayout: {           // (Optional) Saved Visual Editor / Facilitator network node layout
        version: 2,
        panX: number,
        panY: number,
        scale: number,
        positions: { "node_id": { x: number, y: number } }
    },
    initialScores: {          // Key-value pairs of starting scores (default 1-5, or defined in scoreConfigs)
        "score_id": number
    },
    scoreConfigs: {           // (Optional) Advanced configuration for specific scores
        "score_id": {
            min: number,              // Minimum allowed value
            max: number,              // Maximum allowed value
            unit: "string",           // (Optional) Display unit, e.g., '£m', '%'
            visibleToPlayers: boolean,// If false, hidden from standard players
            promptAI: boolean         // If true, include in AI summaries
        }
    },
    assets: [                 // Array of static map points/resources
        {
            id: "string",
            name: "string",
            location: [lat, lng],
            state: "string",  // Custom state (e.g., 'operational', 'damaged', 'deployed')
            hidden: boolean,  // (Optional, default false) If true, hidden from map and station panels until revealed by an effect/action
            tags: ["string"], // UI badges (e.g., 'military', 'cyber')
            image: "string",  // (Optional) Image ID from data/image-library.json (e.g., 'type_45_destroyer')
            briefing: "string"// (Optional) Intelligence brief for the asset
        }
    ],
    briefings: {              // Opening briefing text shown when a player selects their role
        _general: "string",   // Shown to ALL roles (situation overview)
        "role_id": "string"   // Shown only to that specific role
    },
    variantAxes: [            // Independent axes of variability (see Variant Axis Object)
        // ... See below ...
    ],
    stages: [                 // Array of stages to group events and control pacing
        {
            id: "string",     // e.g., 'stage_1'
            name: "string"    // e.g., 'Tension & Sabotage'
        }
    ],
    eventTemplates: [         // Unified flat array of all events AND player-triggered manual actions (marked with isManualAction: true)
        // ... See Event Template Object & Manual Action Node ...
    ],
    aiConfig: {               // AI Configuration for scenario summaries and intelligence briefings
        systemPrompt: "string", // System prompt governing AI behavior and writing style
        scoreLabels: {        // Human-readable labels for the 1-5 score scale
            number: "string"  // e.g., 1: "Critical"
        },
        roleContexts: {       // Guidance for the AI on what each role focuses on
            "role_id": "string"
        },
        scores: {             // Required mapping of score IDs to their AI configuration
            "score_id": {
                label: "string",    // Display label for the score (e.g. "Public Panic")
                subject: "string",  // Lowercase subject used in sentences (e.g. "public panic")
                isPlural: boolean,  // True if subject takes plural verbs (e.g. "ammo reserves are")
                roles: ["string"]   // Which roles this score is relevant to
            }
        }
    }
}
```

## 4. Variant Axis Object
Each axis represents an independent opening condition. The facilitator picks one option per axis. All selections stack additively.

```javascript
{
    id: "string",             // Unique identifier (e.g., 'pow_location')
    name: "string",           // Display label (e.g., 'HMS Prince of Wales Location')
    options: [
        {
            id: "string",
            name: "string",           // Button label (e.g., 'Deployed to RIMPAC')
            briefingText: "string",   // General text shown to all roles in the briefing
            roleBriefings: {          // Role-specific briefing text (same pattern as roleDescriptions)
                "role_id": "string"
            },
            scoreModifiers: {         // Additive deltas applied to initialScores (clamped 1-5)
                "score_id": number    // E.g., { "military_readiness": -1 }
            },
            assetModifiers: [         // Assets merged by ID (matching IDs replaced, new IDs appended)
                { id, name, location, state, tags }
            ]
        }
    ]
}
```

## 5. Event Template Object
Events define map incidents and generate decision tasks for players.

```javascript
{
    id: "string",             // Unique identifier referenced by triggers/unlocks
    name: "string",           // Display title
    stage: "string",          // (Optional) ID of the stage this belongs to
    description: "string",    // General description visible to everyone
    image: "string",          // (Optional) Image ID from data/image-library.json (e.g., 'ev_cyber_london')
    location: [lat, lng],     // Where the marker drops on the map
    assetLocation: "asset_id",// (Optional) Dynamically inherits marker coordinates from a live asset's location
    possibleLocations: [      // (Optional) Array of possible locations. If provided, server picks one randomly.
        [lat, lng], [lat, lng]
    ],
    _canvasPos: { x: number, y: number }, // (Optional) Saved node position in Visual Editor canvas
    repeatable: boolean,      // If false, the event moves to "Used" after being triggered once.
    sound: "string",          // (Optional) Sound effect triggered on 'display' role: 'klaxon' | 'explosion' | 'sonar' | 'teletype' | 'alert'
    
    // Advanced Logic (Optional)
    isOpeningEvent: boolean,  // If true, marks this event as the single canonical opening event (Column 0 root in flow graphs). Every scenario with multiple nodes must designate exactly one opening event, and all other nodes must trace back to it.
    isEndGame: boolean,       // If true, marks this event as an endgame conclusion node.
    isManualAction: boolean,  // If true, this node is a player-triggered Manual Action (requires 'initiator' array) rather than a facilitator/timer-triggered event.
    autoTriggerOnConditions: boolean, // If true, automatically fires this event during active gameplay as soon as 'conditions' are met (evaluated after effects and facilitator score updates). Also counts as reachable from the opening event when score/asset conditions are present.
    requiresUnlock: boolean,  // If true, this event is hidden from the Facilitator until a decision explicitly unlocks it.
    visibleTo: ["string"],    // (Optional) Array of roles that can see this event. If used, the 'display' role is also hidden from it.
    hiddenFrom: ["string"],   // (Optional) Array of roles that cannot see this event. If used, the 'display' role is also hidden from it.
    conditions: {             // Requirements for this event to be available/triggerable (supports recursive all / any / not nesting)
        minScores: { "score_id": number }, // E.g. { "global_panic": 4 } (score >= value)
        maxScores: { "score_id": number }, // E.g. { "public_order": 2 } (score <= value)
        assetStates: { "asset_id": "required_state" }, // E.g. { "area51": "operational" } (alias: 'assets')
        visibleAssets: ["asset_id"],      // Asset(s) that must currently be visible/revealed
        hiddenAssets: ["asset_id"],       // Asset(s) that must currently be hidden/undetected
        assetVisibility: { "asset_id": boolean }, // Specific visibility: true=visible, false=hidden
        unlockedEvents: ["event_id"],     // Event IDs that must have been unlocked
        triggeredEvents: ["event_id"],    // Event IDs that must have already triggered
        notTriggeredEvents: ["event_id"], // Event IDs that must NOT have triggered yet (closes/expires availability)
        activeRoles: ["role_id"],         // All of these roles must be active players in the session
        anyActiveRoles: ["role_id"],      // At least one of these roles must be active players in the session
        all: [ /* nested condition objects (logical AND) */ ],
        any: [ /* nested condition objects (logical OR) */ ],
        not: { /* nested condition object (logical NOT) */ }
    },
    
    triggerEvents: [          // (Optional) Downstream events automatically scheduled when this event fires
        {
            id: "event_id",
            delayMs: number,
            probability: number // 0.0 to 1.0
        }
    ],

    autoEffects: {            // (Optional) Immediate effects applied as soon as the event triggers (supports the full Effects schema)
        revealAssets: ["asset_id"],       // Reveals previously hidden asset(s) on map and station panels
        hideAssets: ["asset_id"],         // Hides visible asset(s)
        assetVisibilityChanges: { "asset_id": boolean },
        assetStateChanges: { "asset_id": "new_state" },
        deployAssets: { "asset_id": 120000 },
        scores: { "score_id": number },
        unlockEvents: ["event_id"],
        triggerEvents: [{ id: "event_id", delayMs: number, probability: number }],
        randomEvents: [{ id: "event_id", delayMs: number, probability: number, outcomeMessages: [] }],
        conditionalEffects: [{ conditions: {}, effects: {} }],
        outcomeMessages: [
            {
                roles: ["defence", "display"],
                title: "Immediate Incident Update",
                message: "Targeted outcome message delivered on event trigger.",
                severity: "warning"
            }
        ]
    },
    
    facilitatorNotes: "string", // Secret context only shown in the Facilitator's info panel before triggering
    
    roleDescriptions: {       // Secret intelligence shown only to specific roles
        "role_id": "string"   // E.g., home: "Classified report..."
    },
    decisions: [              // Array of choices presented to roles
        // ... See Decision Task Object ...
    ]
}
```

## 6. Decision Task Object
Presented to a specific role when an event is triggered.

```javascript
{
    role: "string",           // Which station receives this decision
    visibleTo: ["string"],    // (Optional) Array of roles that can see this decision is pending or resolved.
    hiddenFrom: ["string"],   // (Optional) Array of roles that cannot see this decision is pending or resolved.
    text: "string",           // The prompt/question
    timeLimitMs: number,      // (Optional) Auto-resolve the task after this many milliseconds
    defaultOptionId: "string",// (Optional) The ID of the option chosen when time limit expires
    options: [                // Array of possible answers
        {
            id: "string",
            text: "string",   // The button text
            conditions: {     // (Optional) If present, this option is hidden from the player when conditions are not met
                assetStates: { "asset_id": "required_state" }, // Alias: 'assets'
                visibleAssets: ["asset_id"],      // Asset(s) that must currently be visible/revealed (e.g. target must be detected before strike option appears)
                hiddenAssets: ["asset_id"],       // Asset(s) that must currently be hidden/undetected
                assetVisibility: { "asset_id": boolean }, // Specific visibility: true=visible, false=hidden
                minScores: { "score_id": number },
                maxScores: { "score_id": number },
                unlockedEvents: ["event_id"],
                triggeredEvents: ["event_id"],
                notTriggeredEvents: ["event_id"],
                activeRoles: ["role_id"],
                anyActiveRoles: ["role_id"],
                all: [ /* nested condition objects */ ],
                any: [ /* nested condition objects */ ],
                not: { /* nested condition object */ }
            },
            effects: {        // What happens when this is clicked
                
                // 1. Modify Global Scores
                scores: { "score_id": number }, // E.g., { "global_panic": +1, "human_resistance": -1 }
                
                // 2. Unlock Manual Events
                unlockEvents: ["event_id"], // Event IDs that become visible to the Facilitator
                
                // 3. Reveal or Hide Assets (ISR Recon / Submersion / Camouflage)
                revealAssets: ["asset_id"], // Array of asset IDs to reveal on map and stations
                hideAssets: ["asset_id"],   // Array of asset IDs to hide from map and stations
                assetVisibilityChanges: {
                    "asset_id": boolean    // Explicit visibility toggle: true = visible, false = hidden
                },

                // 4. Update Asset States
                assetStateChanges: {
                    "asset_id": "new_state_string" // E.g., { "power_grid": "offline" }
                },

                // 4b. Timed Asset Deployment (Pause-Aware)
                // Marks asset as 'deployed' (or custom state) for durationMs, blocking
                // options/actions requiring 'operational', then restores returnState
                // (defaults to the asset's starting state) unless damaged/destroyed meanwhile.
                deployAssets: {
                    "asset_id": 120000, // Shorthand: durationMs (ms)
                    "other_asset": {
                        durationMs: 120000,
                        state: "deployed",       // Optional, defaults to "deployed"
                        returnState: "operational" // Optional, defaults to asset's starting state
                    }
                },

                // 4c. Conditional Effects (Evaluated Against Pre-Effect State)
                conditionalEffects: [
                    {
                        conditions: { /* standard conditions object */ },
                        effects: { /* nested effects object */ }
                    }
                ],

                // 5. Schedule Automatic Events (Independent Rolls)
                triggerEvents: [ 
                    { 
                        id: "event_id",     // The event to trigger
                        delayMs: number,    // Milliseconds to wait before triggering
                        probability: number // 0.0 to 1.0 independent chance of firing
                    } 
                ],

                // 6. Mutually Exclusive Random Outcomes (A || B || nothing)
                randomEvents: [
                    {
                        id: "event_id",     // Mutually exclusive outcome
                        delayMs: number,    // (Optional) Milliseconds to wait before triggering
                        probability: number,// 0.0 to 1.0 (displayed as % in UI; remaining probability below 1.0 = no event)
                        outcomeMessages: [] // (Optional) Immediate outcome messages sent when this branch is rolled
                    }
                ],

                // 7. Targeted Per-Player Outcome Messages (Persistent Acknowledgeable Toasts)
                // Works inside decision option effects, event autoEffects, manual action effects, conditionalEffects, and randomEvents
                outcomeMessages: [
                    {
                        roles: ["defence", "PM"],  // Required: non-empty array of role IDs, or ["all"] for all player roles
                        title: "Strike Confirmed", // (Optional) Short heading; defaults to parent event/action name
                        message: "RAF Typhoon flight neutralized the SAM site with zero allied losses.",
                        messages: [                // (Optional) Variant pool; engine picks one at random when provided
                            "Variant A...",
                            "Variant B..."
                        ],
                        severity: "success",       // (Optional) "info" | "success" | "warning" | "danger" (default: "info")
                        aiRandomize: false         // (Optional) Reserved hook for future AI variation/rewording
                    }
                ]
            }
        }
    ]
}
```

## 7. Manual Action Node (`eventTemplates[]` with `isManualAction: true`)
Actions that players can trigger proactively from the "Actions" menu, stored directly inside `eventTemplates[]` with `isManualAction: true` (there is no separate top-level `manualActions` array).

```javascript
{
    id: "string",             // Unique identifier (e.g., 'act_nuke')
    name: "string",           // Display title
    stage: "string",          // (Optional) Stage grouping ID
    description: "string",    // Description shown to players
    isManualAction: true,     // Required flag distinguishing a player-triggered manual action from a standard event
    repeatable: boolean,      // (Optional, default false) If false, moves to "Used Actions" after firing once
    image: "string",          // (Optional) Image ID from data/image-library.json (e.g., 'act_cyber_offensive')
    initiator: ["string"],    // Array of role IDs that can initiate this action
    requiresApprovalFrom: ["string"], // (Optional) Roles (string or string[]) that must approve before it triggers
    conditions: {             // Requirements for this action to be available (or visible)
        minScores: { "score_id": number },
        maxScores: { "score_id": number },
        assetStates: { "asset_id": "required_state" }, // Alias: 'assets'
        visibleAssets: ["asset_id"],      // Asset(s) that must currently be visible/revealed
        hiddenAssets: ["asset_id"],       // Asset(s) that must currently be hidden/undetected
        assetVisibility: { "asset_id": boolean }, // Specific visibility: true=visible, false=hidden
        unlockedEvents: ["event_id"],
        triggeredEvents: ["event_id"],
        notTriggeredEvents: ["event_id"],
        activeRoles: ["role_id"],
        anyActiveRoles: ["role_id"],
        all: [ /* nested condition objects */ ],
        any: [ /* nested condition objects */ ],
        not: { /* nested condition object */ }
    },
    effects: {                // Supports the complete Effects schema when approved and executed
        scores: { "score_id": number }, // E.g., { military_escalation: +2 }
        unlockEvents: ["event_id"],
        revealAssets: ["asset_id"],     // Reveals previously hidden asset(s)
        hideAssets: ["asset_id"],       // Hides asset(s)
        assetVisibilityChanges: {
            "asset_id": boolean
        },
        assetStateChanges: {
            "asset_id": "new_state_string"
        },
        deployAssets: {
            "asset_id": { durationMs: 120000, state: "deployed", returnState: "operational" }
        },
        conditionalEffects: [
            { conditions: {}, effects: {} }
        ],
        triggerEvents: [
            {
                id: "event_id",
                delayMs: number,
                probability: number
            }
        ],
        randomEvents: [       // Mutually exclusive outcomes: `probability` (0.0..1.0, displayed as % in UI; remainder < 1.0 = no event)
            { id: "event_id", delayMs: number, probability: number, outcomeMessages: [] }
        ],
        outcomeMessages: [
            {
                roles: ["defence", "display"],
                title: "Action Executed",
                message: "Targeted outcome message delivered upon action execution.",
                severity: "info"
            }
        ]
    }
}
```

## 8. Shared Image Library (`data/image-library.json`)
All scenario images live in `public/images/library/` and are cataloged in `data/image-library.json`. Scenarios reference images by their `id` (e.g., `image: "type_45_destroyer"`), which `src/image-library.js` resolves to the serving URL and metadata at load time.

```json
{
    "type_45_destroyer": {
        "id": "type_45_destroyer",
        "file": "/images/library/type_45_destroyer.png",
        "title": "Type 45 Daring-Class Air Defence Destroyer",
        "description": "Royal Navy Type 45 destroyer with SAMPSON radar mast cutting through stormy seas to provide fleet air defence.",
        "tags": ["asset", "military", "naval", "maritime", "air-defence", "destroyer", "uk", "royal-navy"]
    }
}
```
- `tags` is a freeform, non-restrictive array of strings. Any new tags or tag categories added to `data/image-library.json` are dynamically exposed via `GET /api/images/tags` and searchable via `GET /api/images?tag=...&q=...`.

---

## 9. HTTP REST API Reference

Scenarios, images, and system settings are persisted in SQLite (`data/crisis.db`) with separate published baseline (`data`) and working draft (`draft_data`) columns. Admin-only endpoints accept an authenticated `admin` token via `Authorization: Bearer <token>`, `auth_token` cookie, or `?token=<token>`.

### 9.1 Authentication & System Recovery API
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `POST /api/auth/login` | Public | Authenticates `{ username, password }`, sets `auth_token` cookie, and returns `{ success, token, user }`. |
| `POST /api/auth/logout` | Public | Invalidates the caller's session token and clears `auth_token`. |
| `GET /api/auth/me` | Public | Verifies the caller's session token and returns `{ authenticated, user }`. |
| `GET /api/system/version` *(alias `GET /api/version`)* | Public | Returns `{ name, version, releasedAt }` from `package.json` and `src/version.json` with `Cache-Control: no-store`. |
| `GET /api/system/reset-status` | Public | Returns `{ hasAdminPassword, authenticated, hasEnvSecret, recoveryCodeFile }` for the `/reset` console. |
| `POST /api/system/request-recovery-code` | Public (Rate-Limited) | Generates a fresh 8-character one-time recovery code (`XXXX-XXXX`), logs it to `stdout`, and writes it to `data/recovery-code.txt`. |
| `POST /api/system/reset` *(alias `POST /reset.php`)* | Protected | Executes `{ action: 'refresh_data' \| 'reset_password' \| 'rebuild_db', recoveryKey, currentPassword, newPassword }` when authorized via active admin session, current password, `RESET_SECRET` / `ADMIN_PASSWORD`, or one-time recovery code. |

### 9.2 Scenario Management & Editor API
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/scenarios` | Public | Lists scenarios (`?publishedOnly=true` filters to published only) with `status`, `hasDraft`, `isBuiltin`, `hasGuide`, `eventCount`, `assetCount`, `version`, and `updatedAt`. |
| `GET /api/scenarios/:id` | Public | Returns a scenario's full JSON (`?draft=true` returns working draft if present), including `_guideHtml`, `guideUrl`, `_meta`, resolved image metadata, and `canvasLayout`. |
| `GET /scenarios/:id/guide.html` | Public | Serves the scenario's HTML Facilitator Guide from SQLite (with automatic disk fallback). |
| `POST /api/scenarios` | Admin | Creates a new scenario in `draft` state. |
| `PUT /api/scenarios/:id/draft` | Admin | Saves draft changes (`_guideHtml` optional) without altering live published games (`has_draft = 1`). |
| `PATCH /api/scenarios/:id/layout` | Admin | Persists `{ canvasLayout: { version, panX, panY, scale, positions } }` into both `data` and `draft_data` **without** dirtying draft state. |
| `POST /api/scenarios/:id/publish` | Admin | Validates the draft (`validateScenario`) and promotes it to the live published baseline (`has_draft = 0`, `status = 'published'`). |
| `POST /api/scenarios/:id/discard-draft` | Admin | Reverts uncommitted draft changes back to the last published baseline (`has_draft = 0`). |
| `POST /api/scenarios/validate` | Admin | Runs schema and flow-graph reachability validation against a scenario payload and returns `{ isValid, errors }`. |
| `POST /api/scenarios/:id/clone` | Admin | Clones/forks an existing scenario under `{ newId, newName }` as a draft. |
| `POST /api/scenarios/:id/reset-builtin` | Admin | Resets a single built-in scenario back to its on-disk `data/scenarios/:id/scenario.js` factory definition. |
| `POST /api/scenarios/refresh-builtin` | Admin | Reloads **all** built-in scenarios, `guide.html` files, and base images from disk into SQLite (`{ success, count, scenarios }`). |
| `POST /api/scenarios/:id/test-session` | Admin | Saves optional draft body and launches an isolated `[TEST]` game session (`useDraft = true`, `isTestSession = true`), returning `{ gameId, scenarioId, redirectUrl }`. |
| `GET /api/scenarios/:id/export` | Public | Exports a single scenario (`scenario.json`, `guide.html`, `acronyms.json`, `images.json`, `images/*`) as a `.zip` archive. |
| `GET /api/scenarios/export-all` | Public | Exports all scenarios bundled inside `all-scenarios.zip`. |
| `POST /api/scenarios/import` | Admin | Imports a scenario `.zip` archive (`?overwrite=true` or `x-overwrite: true` overwrites conflicts; otherwise returns `409` on ID collision). |
| `DELETE /api/scenarios/:id` | Admin | Deletes a scenario and cleans up orphaned custom images. |

### 9.3 Editor Presets, AI Authoring & Image Library API
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/editor/presets` | Public | Returns `{ assets, roles, scores, maps }` presets for the Visual Scenario Editor. |
| `POST /api/ai/suggest-roles` | Admin | Suggests complementary roles based on existing scenario context. |
| `POST /api/ai/generate-briefing` | Admin | Generates a draft role/general briefing suggestion from scenario metadata. |
| `GET /api/images` | Public | Lists shared and custom library images (filterable by `?tag=...` and `?q=...`). |
| `GET /api/images/tags` | Public | Returns all unique image tags across the library. |
| `GET /api/images/:id` | Public | Returns metadata and serving URL for a single image ID. |

### 9.4 Bug & Feedback Reporting API
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/bug-reports` | Public | Returns current bug reporting configuration, sync status, and stored reports. |
| `POST /api/bug-reports` | Public | Submits a new bug/feedback report (syncs to GitHub Issues when enabled). |
| `PATCH /api/bug-reports/:id` | Public | Updates a bug report's `{ status }`. |
| `POST /api/bug-reports/toggle` | Public | Enables/disables the in-app bug reporting widget (`{ enabled, target }`). |
| `POST /api/bug-reports/target` | Public | Sets storage target (`local` or `github`). |
| `POST /api/bug-reports/github-config` | Public | Configures GitHub repository and token for two-way issue sync. |
| `GET /api/bug-reports/test-sync` | Public | Tests GitHub API connectivity and refreshes issue sync status. |
| `GET /api/bug-reports/markdown` | Public | Downloads all bug reports formatted as `BUG_REPORTS.md`. |
| `GET /ping` | Public | Health check endpoint returning `pong`. |

---

## 10. Real-Time Socket.IO Interface & Runtime State

### 10.1 Client $\rightarrow$ Server Socket Events
| Event | Sender | Payload | Description |
| :--- | :--- | :--- | :--- |
| `request_dashboard_data` | Facilitator | *(none)* | Requests summary list of all active game rooms. |
| `create_game` | Facilitator | `{ name }` | Allocates a new 4-digit numeric Game ID (`1000`–`9999`). |
| `delete_game` | Facilitator | `gameId` | Deletes an active game room. |
| `join_game` | Any | `gameId` | Joins a Socket.IO game room and receives `initial_state`. |
| `register_role` | Any | `role` or `{ role, token }` | Claims a station (`facilitator` verifies admin auth token; late joins during `active` games enter `pendingPlayers`). |
| `leave_role` | Player | *(none)* | Releases the caller's current station. |
| `approve_player` / `reject_player` | Facilitator | `targetSocketId` | Approves or rejects a late-joining player waiting in `pendingPlayers`. |
| `kick_player` | Facilitator | `roleId` | Removes a player from their station (`kicked`). |
| `open_lobby` | Facilitator | `{ scenarioId, selectedVariants, aiEnabled }` | Initializes lobby state, applies variant modifiers, and broadcasts `state_update`. |
| `start_scenario` | Facilitator | *(none)* | Validates minimum players/mandatory roles, transitions game to `active`, starts the 1s scheduler loop, and emits `templates` + `state_update`. |
| `toggle_pause_game` | Facilitator | *(none)* | Pauses or resumes all game clocks (scheduled events, timed decisions, and timed `deployAssets`). |
| `reset_game` | Facilitator | *(none)* | Resets an `active` or `ended` game back to `lobby` while preserving connected client roles and selected variants. |
| `end_scenario` | Facilitator | *(none)* | Ends the scenario and returns the room to `holding` state. |
| `trigger_event` | Facilitator | `eventId` | Triggers a scenario event template immediately. |
| `pause_scheduled_event` / `resume_scheduled_event` / `delete_scheduled_event` / `force_trigger_scheduled` | Facilitator | `scheduledUuid` | Controls individual queued items in `gameState.scheduledEvents`. |
| `change_stage` | Facilitator | `stageIndex` | Updates `gameState.currentStageIndex`. |
| `update_scores` | Facilitator | `{ [scoreId]: number }` | Manually overrides scores, evaluates `autoTriggerOnConditions` events, and triggers AI SITREP updates. |
| `dismiss_decision` | Facilitator | `taskId` | Marks a pending decision task as dismissed/resolved. |
| `trigger_manual_action` | Player | `actionId` | Initiates a Manual Action (`isManualAction: true`), either executing immediately or creating an approval task. |
| `submit_decision` | Player | `{ taskId, optionId }` | Resolves a pending decision task, applies option effects (including `outcomeMessages`), and emits `decision_made` + `state_update`. |
| `acknowledge_outcome` | Player / Display | `outcomeId` | Appends the caller's role to `outcome.acknowledgedBy[]` and broadcasts `state_update`. |
| `toggle_ai_enabled` | Facilitator | `{ gameId, enabled }` | Toggles AI Intelligence Briefings ON/OFF during live games. |
| `request_ai_briefing` / `submit_ai_briefing` / `submit_scenario_summary` | Client / Facilitator | `{ role, text, ... }` | Coordinates WebLLM briefing generation and distribution. |

### 10.2 Server $\rightarrow$ Client Socket Events
| Event | Recipient | Payload | Description |
| :--- | :--- | :--- | :--- |
| `dashboard_data` | All | `GameSummary[]` | Broadcasts active games list for the Facilitator hub. |
| `game_created` / `game_joined` / `game_not_found` | Caller | `gameId` | Confirms room creation/join or reports invalid Game ID. |
| `initial_state` / `state_update` | Room | `gameState` | Full synchronized runtime game state (filtered client-side by `visibleTo` / `hiddenFrom`). |
| `templates` | Facilitator / Room | `EventTemplate[]` | Sends non-manual `eventTemplates` for the Facilitator Event Explorer & Network graph. |
| `active_roles` / `pending_players` | Room | `string[]` / `Record<socketId, role>` | Tracks occupied stations and late-join approval queue. |
| `role_registered` / `role_error` / `role_pending_approval` / `role_rejected` / `kicked` | Caller | `role` / `errorMsg` | Station assignment lifecycle events. |
| `decision_made` | Room | `{ role, text, eventName, taskInfo }` | Triggers transient toast notification when another role resolves a decision. |
| `generate_ai_briefing` / `generate_ai_briefing_all` | Room | `{ role, mode, context }` | Prompts WebLLM host to generate updated role SITREPs. |

### 10.3 Runtime `gameState` Object
```javascript
{
    status: "holding" | "lobby" | "active" | "ended",
    isPaused: boolean,
    scenarioId: "string",
    endGameEventId: "string",        // Present when status === 'ended'
    currentStageIndex: number,
    aiEnabled: boolean,
    scenarioConfig: { /* Public scenario metadata, mapConfig, roles, briefings, scoreConfigs, manualActions, canvasLayout */ },
    scores: { "score_id": number },
    assets: [
        {
            id, name, location, state, initialState, hidden, tags, image, imageMeta, briefing,
            deployedUntil: number,       // (Optional) Epoch ms when timed deployment completes
            deployedState: "string",     // (Optional) Active deployed state
            deployReturnState: "string", // (Optional) State restored upon completion
            deployPaused: boolean,
            deployRemainingMs: number
        }
    ],
    events: [ /* Triggered event instances with id, templateId, name, location, description, roleDescriptions, timestamp */ ],
    decisionTasks: [ /* Pending & resolved decision tasks with id, eventId, role, text, options, status, selectedOption, timeLimitMs, startTime */ ],
    unlockedEvents: ["event_id"],
    scheduledEvents: [
        { uuid, templateId, triggerTimeMs, paused, timeRemainingMs }
    ],
    outcomeMessages: [
        {
            id: "out_...",
            eventId: "evt_...",
            sourceName: "string",
            title: "string",
            message: "string",
            severity: "info" | "success" | "warning" | "danger",
            roles: ["role_id"],          // Resolved target roles (or ['all'])
            acknowledgedBy: ["role_id"], // Roles that have clicked Acknowledge
            aiRandomize: boolean,
            timestamp: number
        }
    ],
    aiBriefings: { "role_id": { text, seeds, timestamp } },
    aiScenarioSummaries: { "role_id": { text, prompt, timestamp } }
}
```
