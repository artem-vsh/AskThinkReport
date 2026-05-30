# Ask Think Report Design

## Purpose

Build a fully functional local-first reporting prototype for analysts working with messy, semi-structured Excel models. The app should ingest workbooks, build a defensible grounding layer, ask the analyst for targeted clarifications, and generate McKinsey-style reports through model-orchestrated drafting, analysis, finalization, and reflection.

The initial version runs locally with SQLite and local artifact storage, but its architecture must be ready for Postgres, server-side workers, multi-user deployment, prompt A/B testing, evals, and parallel development by independent agents.

## Product Principles

- Local-first now, migration-ready later.
- Fully functional prototype, no fake chat or fake ingest behavior.
- Use the OpenAI SDK where possible instead of a developer-only CLI path, so the app can become distributable.
- Keep prompts as versioned product assets; they may decide the product's quality.
- Prefer top-down, concise, fact-based, no-filler report outputs.
- Treat the user as a clarification tool during ingest; the model should avoid over-assuming.
- Preserve traceability from final report claims back to workbook versions, cells, formulas, assumptions, user answers, and external workbook dependencies.
- Keep frontend and backend modules narrow enough that future subagents can work independently.

## Recommended Approach

Use a modular local web app:

- Frontend: React, Vite, TypeScript.
- Backend: FastAPI, Python, SQLite.
- Storage: local application data folder with structured artifact workspaces.
- Workers: one-at-a-time queue in the first version, with job records designed for future parallel execution.
- AI: OpenAI Python SDK behind a model gateway and prompt registry.

This approach delivers a real local product loop quickly while preserving the main migration paths.

## High-Level Architecture

The system is split into feature modules with explicit contracts.

Frontend feature modules:

- `frontend/src/features/leftRail/chatsTab/`
- `frontend/src/features/leftRail/excelsTab/`
- `frontend/src/features/chat/`
- `frontend/src/features/ingest/`
- `frontend/src/features/reportDrawer/`
- `frontend/src/features/settings/`
- `frontend/src/shared/api/`
- `frontend/src/shared/ui/`
- `frontend/src/shared/types/`

Backend feature modules:

- `backend/app/features/files/`
- `backend/app/features/ingest/`
- `backend/app/features/chat/`
- `backend/app/features/reporting/`
- `backend/app/features/settings/`
- `backend/app/ai/`
- `backend/app/db/`
- `backend/app/storage/`
- `backend/app/jobs/`

Each backend feature should own its router, schemas, service, repository interface, tests, and contract notes. Shared backend code should stay limited to database sessions, storage adapters, job runner primitives, model gateway, prompt registry, and common errors.

## Screens And UX

### Chat Workspace

The default screen uses a wide-chat layout with a left rail and optional report drawer.

Left rail:

- Chats tab lists chats and run status badges.
- Excels tab lists workbooks with checkboxes to include or exclude them from analysis.
- The whole left rail is a drag-and-drop target for Excel uploads, regardless of active tab.
- The Excels tab has a circular `+` button at the bottom for file selection.
- Scoped Excels for the current chat are highlighted with a distinct background after scope finding completes.
- In-progress Excels remain visible; clicking one opens that file's ingest workflow.

Center chat:

- New Chat button in the top right.
- User prompt input.
- Messages and report-run events.
- Progress indicators for scope finding, preview generation, analysis, finalization, and reflection.
- User suggestions can revise the active draft and may restart preview and analysis work.

Report drawer:

- Opens from a report affordance in the chat.
- Renders Markdown with sourced visuals.
- Defaults to latest Final version if available, otherwise latest Preview.
- Lets the user switch between report versions.
- Shows an analysis spinner while analysis is still running.

### Ingest Screen

Ingest is a full workflow, not a simple upload status page.

It shows:

- file save status
- workbook parsing status
- model lineage progress
- generated questions as they arrive
- answered and unanswered questions
- dependency and version-impact warnings
- activation status

An Excel becomes active only after required questions are answered and final lineage artifacts are complete.

### Settings Screen

Settings includes:

- API key entry
- model/provider defaults
- test model connection action
- local storage path visibility
- future-ready configuration section for evals and prompt variants

Secrets are local in the first version but accessed through a configuration service so server deployment can later switch to managed secrets.

## Ingest Workflow

Ingest is the core grounding workflow. Most source Excels are expected to be low-quality, semi-structured, and ambiguous.

For each uploaded Excel version, the system should:

1. Save the original workbook.
2. Create immutable file-version metadata.
3. Extract workbook structure: sheets, used ranges, tables, formulas, named ranges, hidden rows/sheets, merged cells, row/column patterns, and obvious dirty-data issues.
4. Detect explicit external links: formulas, references, named ranges, Power Query connections if available, path references, and pasted source hints.
5. Detect semantic links: matching metrics, repeated table shapes, shared periods/entities, hardcoded values that look computed elsewhere, copied report tabs, and suspicious totals.
6. Ask the model to produce initial `lineage.md` and `lineage.json`.
7. Generate analyst questions from ambiguity gaps.
8. Display questions as they arrive with answer options, custom-answer support, or textbox-only answers.
9. Persist every answer to the file ID and feed answers back into the lineage process.
10. Repeat until no blocking lineage questions remain.
11. Mark the version active when final lineage artifacts are ready.

Final lineage must support report grounding. For each meaningful data point or metric, lineage should describe:

- source workbook identity and version
- source sheet/cell/range/table
- whether it is raw input, formula-derived, hardcoded assumption, pasted value, user-confirmed assumption, or externally sourced
- formulas or transformations used
- upstream workbook/model dependency when known or suspected
- confidence and caveats
- user answers that support the interpretation

The ingest model should be conservative. It should expose uncertainty, ask targeted questions, and avoid smoothing messy workbook structure into unjustified certainty.

## Workbook Versioning And Dependency Impact

Each upload is an immutable Excel version. Versions may be grouped under a logical workbook/model identity when the user confirms they are versions of the same model.

When a new version is uploaded, ingest compares it to prior versions:

- sheets/ranges added, removed, renamed, or reshaped
- formula changes
- hardcoded values replacing formulas
- formulas replacing hardcodes
- metrics appearing or disappearing
- source dependencies changing
- user assumptions that may no longer apply

If other workbooks depend on a changed workbook, the system creates dependency impact issues. Examples:

- A source range used by another workbook changed.
- A metric disappeared.
- A formula changed materially.
- A previously confirmed semantic relationship is now questionable.
- A downstream workbook may be using stale or missing data.

These issues should surface in ingest and reporting caveats until resolved.

## Chat-To-Report Workflow

A chat prompt starts an orchestrated reporting run.

### Step 1: Scope Finder

The scope finder reads available Excel lineage MD/JSON artifacts and selects the target workbook set for the question. The selected scope is shown in the Excels sidebar by highlighting in-scope files for the current chat.

The scope finder should explain why each workbook is included or excluded and note missing dependencies or uncertainty.

### Join: Start Reporting Run

After scope is established, preview generation and analysis start as coordinated background tracks.

### Step 2a: Preview Generation

The preview process builds a report skeleton:

- top-down executive summary
- proposed answer structure
- chart and visual placeholders
- data stubs
- required analysis requests
- source needs
- explicit assumptions and caveats

Once the first draft is ready, it becomes viewable in the report drawer with a Preview tag. The draft can keep updating live.

### Step 2b: Analysis

The analysis process runs in parallel. It reads lineage artifacts, workbook data, user answers, and the shared reporting run exchange file. It performs the computations needed to replace stubs with real findings and visuals.

Preview generation can refine what analysis needs by writing data requests to the exchange file. Analysis writes structured results back to the same run workspace.

### Step 3c: User Suggestions

After the first draft is viewable, the user may ask to augment or change it. Suggestions update preview generation and may create new analysis requirements. A meaningful user-requested change creates a new report version boundary.

### Step 3z: Report Finalization

When analysis completes, finalization updates the latest draft with actual data, charts, sources, and grounded findings. A final report version is saved.

### Join: Completed Increment

The system now has a completed report increment containing scope, preview, analysis, finalization, visuals, and provenance.

### Step 4a: Reflection Loop

A reflection process checks:

- whether the report answers the user's question
- whether the logic is fact-based and sufficiently grounded
- whether the answer is top-down and concise
- whether second-level insights are available
- whether additional analysis is needed

Reflection can start another preview and analysis increment. User suggestions can still happen at this stage, causing preview and analysis to restart before another finalization.

## Report Visuals

Visuals are first-class report artifacts, not images pasted into Markdown without metadata.

Each visual artifact includes:

- `visual_spec.json`: what the chart or image should communicate
- placeholder Markdown in the preview draft
- `visual_data.json`: computed data once available
- `visual_render.svg`, `visual_render.png`, or `visual_render.html`
- source references to Excel lineage and analysis outputs
- status: placeholder, requested, data-ready, rendered, final, superseded

Preview reports may include chart placeholders and data stubs. Finalization replaces them with actual rendered visuals while preserving version history.

Markdown rendering should support embedded image URLs and local report visuals. When a report references an image URL, the report drawer should render the image and preserve source attribution.

Data-driven visuals should use declarative chart specs in the first version. Store a Vega-Lite-compatible `visual_spec.json`, a normalized `visual_data.json`, and rendered SVG or PNG output. This keeps preview placeholders, final charts, and future regenerated visuals tied to auditable data and source references.

## Artifact Store

Use a structured local artifact store under the user's application data folder.

On macOS:

```text
~/Library/Application Support/AskThinkReport/
  askthinkreport.sqlite
  files/
    {file_id}/
      original.xlsx
      versions/{file_version_id}/original.xlsx
      versions/{file_version_id}/structure.json
      versions/{file_version_id}/lineage.md
      versions/{file_version_id}/lineage.json
      versions/{file_version_id}/questions.json
      versions/{file_version_id}/answers.json
      versions/{file_version_id}/dependency_issues.json
  runs/
    {run_id}/
      scope.json
      status.md
      exchange.json
      preview.md
      analysis_results.json
      final.md
      reflection.json
      versions/{version_id}.md
      visuals/{visual_id}/visual_spec.json
      visuals/{visual_id}/visual_data.json
      visuals/{visual_id}/visual_render.svg
```

SQLite stores canonical metadata, lifecycle state, relationships, indexes, ownership, and search/filter fields. Files store heavier model-readable artifacts and generated outputs. Database records include artifact path, type, version, checksum, producer, and source references.

## Cross-Agent Coordination

Agents and model processes should communicate through durable run artifacts and database events, not hidden process memory.

Each reporting run has:

- `status.md`: human/model-readable current state and task board
- `exchange.json`: structured preview-analysis data requests and responses
- events table: scope decisions, draft updates, analysis asks, user suggestions, finalizations, reflections, restarts
- artifacts table: every MD/JSON/report/chart output with type, version, producer, and source references

Coordination rules:

- Preview writes data needs into `exchange.json`.
- Analysis polls or receives pending data needs and writes result payloads.
- Finalization reads the latest draft plus analysis results.
- User suggestions create events and may create report version boundaries.
- Reflection can enqueue the next increment.
- Later parallel workers must be able to process separate jobs without changing these contracts.

## Prompt System

Prompts are versioned, testable modules.

Prompt families:

- ingest lineage
- ingest questions
- dependency detection
- version comparison
- scope finder
- report preview
- report analysis
- report revision
- report finalization
- report reflection

Each prompt module owns:

- prompt key and version
- prompt template
- model/settings defaults
- input schema
- output schema
- parser and validation rules
- fixture examples
- eval cases
- future variant registry for A/B testing

The model gateway logs:

- prompt key
- prompt version
- model
- settings
- input artifact references
- output artifact references
- validation status
- latency
- errors
- user feedback when available

Prompt style requirements for reporting:

- start with the answer
- top-down structure
- concise executive summary
- fact-based logic
- cite source artifacts
- explicitly identify assumptions
- explicitly identify uncertainty
- avoid filler, hype, and invented numbers
- identify whether more analysis is needed

## Data Model Themes

The initial SQLite schema should include these core concepts:

- workspace/user ownership, even if single-user locally
- chats and messages
- file identities and immutable file versions
- workbook lineage artifacts
- ingest jobs and ingest questions
- question answers tied to file versions
- workbook dependency hypotheses and confirmed dependencies
- dependency impact issues
- reporting runs
- run events
- report versions
- report visuals
- artifacts
- model invocations
- prompt versions
- settings

Repository interfaces should keep SQLite replaceable by Postgres later.

## API Shape

The backend should expose separate routers by feature:

- `/api/files`: upload, list, active toggles, version metadata, dependency issues
- `/api/ingest`: job status, questions, answer submission, activation
- `/api/chats`: chats, messages, new chat, chat scope
- `/api/reports`: run status, report versions, report Markdown, visuals
- `/api/settings`: provider config, model test

Frontend modules should consume typed API clients rather than calling `fetch` directly from UI components.

## Error Handling And Recovery

The prototype should surface errors clearly:

- upload failure
- workbook parse failure
- model call failure
- invalid model output
- unanswered required questions
- unresolved dependency issues
- analysis stuck or failed
- finalization failed

Jobs should persist status and failure details. A failed job should be retryable where safe. Partial artifacts should remain available for debugging, marked with status and producer metadata.

## Testing Strategy

Before real sample workbooks are available:

- unit test repository and service boundaries
- test artifact path creation
- test prompt schema validation with fixtures
- test markdown/report version selection logic
- test job state transitions
- test UI rendering for chat, ingest, report drawer, settings

After sample Excels are provided:

- test ingest on real messy workbooks
- verify questions are generated and persisted
- verify final lineage references cells/ranges/formulas
- verify report scope selection uses lineage artifacts
- verify report visuals update from placeholder to data-backed
- verify version comparison catches structural changes
- verify dependency impact issues surface when a source workbook changes

## Initial Implementation Choices

- Model selection is configurable through Settings. The scaffold should not bury model names inside feature code; prompt modules provide defaults through the model gateway.
- Job updates use periodic polling in the first version, matching the requested ingest behavior. The job/event schema should still allow server-sent events later.
- API keys are saved through a local secrets adapter. On macOS, use Keychain through a Python keyring-compatible library; if unavailable, fail clearly and ask the user to configure credentials again instead of silently writing secrets into plain SQLite.
- Data-driven charts use Vega-Lite-compatible specs and render to local SVG or PNG artifacts.
- Packaging is out of scope for the first scaffold, but the SDK-based model gateway and Settings screen should avoid CLI-only assumptions.
