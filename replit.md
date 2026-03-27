# Workspace

## Overview

Healthcare VR Clinical Simulation App — a full-stack browser-based VR/3D web application for medical training, built on a pnpm workspace monorepo.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS v4
- **3D/VR**: React Three Fiber, @react-three/drei, @react-three/xr, Three.js
- **UI Animations**: Framer Motion
- **Routing**: Wouter

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port 8080, served at /api)
│   └── healthcare-vr/      # React + Vite frontend (served at /)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## App Features

- **Dashboard** — Lists 5 LTC / Code White de-escalation scenarios with category, difficulty, duration
- **Pre-simulation Setup** — User enters their name and sees scenario objectives before starting
- **3D Simulation with Multiple-Choice Mechanic** — React Three Fiber canvas showing a 3D LTC care environment. Each step presents a multiple-choice question (4 options). Correct answer → advance to next step with green feedback. Wrong answer → resident escalates (levels 0–3: calm → mildly agitated → highly agitated → Code White), red vignette flash, wrong option disabled for retry. Score penalizes wrong answers and slow completion.
- **Visual Escalation** — The 3D resident figure changes color/glow and sway animation speed based on escalation level. At level 3, emergency red lighting activates. Objects in the scene (e.g., thrown food tray) change state at high escalation.
- **WebXR Support** — "Enter VR" button appears on browsers supporting WebXR immersive-vr sessions
- **Results Screen** — Score, time, steps completed, grade, and feedback after simulation
- **Leaderboard & History** — Top scores and recent run history from the database

## Scenarios (LTC / Code White De-escalation)

1. **Code White: Personal Care Refusal** (Beginner, 10 min) — Morning care refusal in care room
2. **Code White: Sundowning & Exit-Seeking** (Intermediate, 12 min) — Hallway wandering at end of day
3. **Code White: Meal Refusal & Agitation** (Intermediate, 10 min) — Dining room throwing objects
4. **Recognizing Code White Triggers** (Beginner, 8 min) — Proactive prevention in care room
5. **Post-Code White: Debrief & Documentation** (Beginner, 8 min) — After-incident procedures

## Database Schema

- `scenarios` — Scenario definitions (title, description, category, difficulty, duration_minutes, step_count)
- `scenario_steps` — Steps per scenario (step_number, title, instruction, object_id, point_value, **choices** JSONB array of `{text, isCorrect}`, **feedbackCorrect**, **feedbackIncorrect**)
- `simulation_runs` — Each run attempt by a user (status, score, duration, steps_completed)
- `step_completions` — Individual step records within a run

## API Endpoints (all at /api)

- `GET /healthz` — Health check
- `GET /scenarios` — List scenarios
- `GET /scenarios/:id` — Get scenario with steps
- `POST /simulation-runs` — Start a run
- `GET /simulation-runs/:id` — Get run status
- `POST /simulation-runs/:id/steps` — Record step completion
- `POST /simulation-runs/:id/complete` — Complete a run with score
- `GET /leaderboard` — Top scores (optional ?scenarioId=N&limit=N)
- `GET /history` — Recent completed runs

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly`
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client and Zod schemas from OpenAPI

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server serving all routes under `/api`.

### `artifacts/healthcare-vr` (`@workspace/healthcare-vr`)

React + Vite frontend. Uses @react-three/fiber for 3D simulation environments, @react-three/xr for WebXR support.

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL.

- `pnpm --filter @workspace/db run push` — push schema changes to DB
- `pnpm --filter @workspace/db run push-force` — force push (use when there are conflicts)

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec and Orval codegen config.

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas. Used by `api-server` for request/response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks. Used by the frontend for API calls.
