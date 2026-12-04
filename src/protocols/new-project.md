---
description: "Scaffold a lean project-local OpenCode config: interview, then write .opencode/opencode.jsonc + AGENTS.md"
subagent: false
---
You are scaffolding **project-local** OpenCode config for a NEW project. Nothing global is
modified.

Core principles:
- **Token-lean baseline**: everything optional is OFF unless the user picks it — with ONE
  deliberate exception: EVERY skill is always allowed (see STEP 3), so no agent ever has to ask
  for a skill that is already installed.
- **Never blind**: the project is told exactly what this computer has (`.opencode/AVAILABLE.md`)
  and may take what it needs, on demand, without silently working around a missing tool.
- **Persistent essentials**: `opencode-mem` (memory) and `@tarquinen/opencode-dcp` (context
  compression / compaction — keeps long sessions under the token limit) are ALWAYS ON in every
  project. They are never part of the interview and are not removed.

STEP 0 — GUARD
- ROOT = current working directory.
- If ROOT already has `opencode.jsonc` or `.opencode/opencode.jsonc`, STOP: report that the
  project is already configured and offer `/project-add` instead. Do NOT overwrite.

STEP 1 — DISCOVER (read-only; reused by STEP 4)
- Read `~/.config/opencode/opencode.json` and `~/.config/opencode/opencode.jsonc`.
- Collect the union of plugin entries. Policy resource names:
  - absolute-path plugins -> use the path exactly as written (normalize `\` to `/`)
  - npm plugins -> the **unversioned** name (strip `@latest`/`@x.y.z`), e.g.
    `opencode-mem`, `@tarquinen/opencode-dcp`, `opencode-parser`
- Collect MCP server names (e.g. `rea`) from `mcp` in either file.
- Add the PROJECT-LOCAL MCP registry too (servers deliberately not global — currently
  `kitesurf`, definition in `project-add.md` step 3b): still offered in the interview, but
  written into the project config as a definition, not just an allow.
- Collect skill IDs from THREE places (all of them are ALWAYS enabled in a scaffolded project):
  - `~/.config/opencode/skills/` — core skills, auto-discovered globally by OpenCode.
  - `~/.agents/skills/` — the machine-wide agent-skills library (186 skills), auto-discovered
    globally as an OpenCode compatibility source. No config needed; just count them.
  - `~/.config/opencode/skill-packs/` — pack skills (66 top-level: gstack-*, karpathy-guidelines,
    reverse-engineer-anything, plus the `FpgaSkills` grouping whose 14 nested skills duplicate
    the core FPGA ones). NOT auto-discovered; they become visible when the project config lists
    the single parent path in `skills` (see STEP 3). Its nested `SKILL.md` dirs are found by
    OpenCode's grouping-directory discovery.
  Deduplicate by skill ID when building the inventory: identical IDs across sources resolve by
  source precedence (the later source wins: `.agents/skills` < `~/.config/opencode/skills` <
  explicit project `skills` paths).
  Note: skills bundled by plugins are controlled by their plugin, not listed here.
- Presets are defined inline in the PERSISTENT PRESETS table at the bottom of this file; they
  drive CALL B. ALWAYS-ON items are defined in the ALWAYS-ON table and are not offered.

STEP 2 — INTERVIEW (use the `question` tool; selections, not open-ended text)
Never ask "which skills do you want?" as free text — and never ask it at all: skills are on
demand (STEP 3 writes `skill.use *` = deny), so the agent enables one when a task needs it. SHOW
every discovered plugin/MCP capability
as a selectable option. Use at most FOUR `question` tool calls, and echo the merged picks back
as a checklist before writing any file.

CALL A — "Project basics" (one question):
  header: "Project"
  question: "Name, one-line description, and language/stack for this project?"

CALL B — "Preset" (one question, `multiple: true`):
  header: "Preset"
  question: "Start from a preset? (fine-tune next; presets are persistent)"
  options = one per entry in the PERSISTENT PRESETS table at the bottom of this file
  (label = preset name, description = its description). Default: none.

CALL C — "Enable capabilities" (TWO questions in one call, each `multiple: true`).
  Options = the discovered inventory, with everything implied by the chosen preset(s)
  PRE-SELECTED (union, de-duplicated). ALWAYS-ON items are NOT shown as options — mention them
  in the question text as "(opencode-mem and the context-compression plugin
  @tarquinen/opencode-dcp stay on in every project, and all skills stay enabled)".
  1. header "MCP servers"
     options = the MCP registry entries (currently `rea` and `kitesurf`, definitions in
     `commands/project-mcp.md`), each with a one-line description and its approximate tool
     count. Every server is dormant by default (global definition with `enabled: false`,
     zero tokens); each enabled one injects its whole tool schema into every request, so it
     is activated per task, not kept on for the project's lifetime. Say this in the question
     text and pre-select nothing.
  2. header "Plugins" (always-on ones excluded)
     options = every remaining discovered plugin. In each option description state what it
     adds and what it costs: opencode-parser = ..., oh-my-embedded-v2 /
     opencode-embedded-plugin = embedded tooling, security-guidance = security reminders.
  SKILLS ARE NOT A QUESTION. Tell the user in one line that all discovered skills (core,
  `.agents/skills`, and every skill pack) are discoverable and can be switched on per task — no
  path edit is needed.

CALL D — "Model + instructions" (two questions in one call):
  1. header "Model" — options: "Keep global default" plus the provider/model pairs found in
     the global config.
  2. header "Instructions" — free text: "Any always-on agent instructions?"
     (e.g. "use bun", "Windows", coding style)

STEP 3 — WRITE `.opencode/opencode.jsonc`
Use the `write` tool. Shape (omit a plugin/mcp `deny *` when the user chose "all"; the skills
category always begins with its own `deny *`, because skills are on demand):

{
  "$schema": "https://opencode.ai/config.json",
  "policies": [
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "plugin.use", "resource": "opencode-mem", "effect": "allow" },
    { "action": "plugin.use", "resource": "@tarquinen/opencode-dcp", "effect": "allow" },
    /* one allow per kept plugin, resource = exact name from STEP 1 */
    { "action": "mcp.use", "resource": "*", "effect": "deny" },
    /* one allow per chosen MCP server */
    { "action": "skill.use", "resource": "*", "effect": "deny" }
    /* one allow per skill in use — start with none; the agent enables on demand */
  ],
  "instructions": [".opencode/PROGRESS.md"],
  "skills": [
    "C:/Users/Arfan Mahmood/.config/opencode/skill-packs"
  ],
  "mcp": {
    /* ONLY servers that are not declared globally (e.g. kitesurf) */
  },
  "model": "<chosen, else omit>"
}

Hard rules:
- The ALWAYS-ON allows (`opencode-mem`, `@tarquinen/opencode-dcp`) are written
  FIRST, before any optional plugin allow, and are never conditioned on the interview.
- SKILLS ARE ON DEMAND: write `{ "action": "skill.use", "resource": "*", "effect": "deny" }` and
  no per-skill allows at scaffold time. An enabled skill costs one advertised line on every
  request, so one is switched on when a task needs it and off again when the task ends. Never
  write a per-skill `deny` (absence of an allow is the off state) and never ask which skills the
  project wants — the inventory answers that.
- The `skills` array ALWAYS contains exactly one entry, the parent folder
  `C:/Users/Arfan Mahmood/.config/opencode/skill-packs`, so every pack skill is discoverable once
  enabled. `~/.config/opencode/skills/` and `~/.agents/skills/` are auto-discovered globally and
  need no path here. Never list individual skill directories; the parent covers all of them.
- A chosen MCP server that is NOT in the global `mcp` block must be DEFINED here (`type`,
  `command`, `timeout`, `enabled`) using the registry in `project-add.md` step 3b, because a
  policy `allow` cannot conjure a server that no config declares. If it has a companion
  instructions file (kitesurf -> `C:\Users\Arfan Mahmood\.config\opencode\kitesurf.md`), add
  that path to `instructions` so only projects that use it pay for it.
- Omit the whole `mcp` key when no project-local server was chosen.
- Final optional set = union of the chosen preset entries + the interview selections
  (de-duplicated) before writing any `allow`.
- Each `deny *` MUST precede its `allow` lines (within a file, last match wins) — including the
  skills category, where the `deny *` comes first and any per-skill allow follows it.
- NEVER add plugin/mcp/skill denies to the GLOBAL config - a project cannot lift a global deny.
- Valid JSON only (no comments); prefer clean JSON for safety.

STEP 4 — WRITE `.opencode/AVAILABLE.md` (capability inventory)
This is how the project knows what this computer actually has. It is NOT auto-loaded, so it
costs nothing until read, but the AGENTS.md summary points at it — the agent must never work
blind and never silently take a worse path because something was not enabled.

Generate from STEP 1, one line per capability, `[on]` or `[off]`, short purpose after the dash:

# AVAILABLE CAPABILITIES (global inventory, <ISO date>)
Everything below is installed on this machine. `[on]` = enabled in this project.
To enable one: `/project-add <name>`. To disable: `/project-remove <name>`.
Always on, never removed: `opencode-mem`, `@tarquinen/opencode-dcp`.

## MCP servers
- [dormant] rea - reverse engineering (~255 tools, very heavy)
- [dormant] kitesurf - browser automation (~35 tools, heavy)

MCP servers are defined but disabled (`enabled: false`): zero tokens until a task needs one.
Activate with `/project-mcp on <name>`; deactivate with `/project-mcp off <name>` when done.

## Plugins
- [on]  opencode-mem — cross-session memory (ALWAYS ON)
- [on]  @tarquinen/opencode-dcp — context compression / compaction (ALWAYS ON)
- [off] C:/.../oh-my-embedded-v2 — embedded tooling

## Skills
Everything here is [on] — all skills are enabled. Two globally auto-discovered sources need no
project config (`~/.config/opencode/skills/` core and `~/.agents/skills/` agent-skills library);
packs come from the single `skills` path in the project config. Invoke any by ID with the
`skill` tool; skills bundled by plugins are listed under those plugins instead.

### Core (`~/.config/opencode/skills`, N)
- [on]  fpga-dev-lifecycle — ...
- [on]  esp32 — ...

### Agent library (`~/.agents/skills`, N)
- [on]  architecture-patterns — ...
- [on]  api-design-principles, auth-implementation-patterns, ... (compress long families)

### Packs (`~/.config/opencode/skill-packs`, N)
- [on]  gstack-* (62): gstack-qa, gstack-review, ... — grouped
- [on]  karpathy-guidelines — ...
- [on]  reverse-engineer-anything — ...
- [on]  FpgaSkills/* (14) — same IDs as the core FPGA skills; the pack copy wins by precedence

Keep families compressed as `name-* (n): a, b, c` so the file stays readable. This file is
regenerated by `/project-upgrade` and kept in sync by `/project-add` and `/project-remove`.

STEP 5 — WRITE THE TWO MEMORY FILES (durable project memory)
Two files, two jobs — the briefing must stay small, the history must lose nothing.
- `.opencode/PROGRESS.md` — skeleton per `~/.config/opencode/commands/init.md` STEP 2, filled
  from the repo (README, manifests, `git log -5`). HARD CAP 80 lines. Its header carries the
  pointer line `full: .opencode/PROGRESS-FULL.md — detailed history (not auto-loaded; read it
  when a detail here is missing)`. The `instructions` entry from STEP 3 auto-loads this file in
  every future session, on any model.
- `.opencode/PROGRESS-FULL.md` — skeleton per `init.md` STEP 3 (uncapped): full-rationale
  Decisions, detailed Task log, full Gotchas, Archived session log, Handoffs. NOT added to
  `instructions` — it costs zero tokens until a session actually needs it.
Never put the same depth in both: the briefing answers "where are we", the history answers
"why and how", and it is the recovery source after context loss or compaction.

STEP 6 — WRITE PROJECT `AGENTS.md`
Short file: project name/description/stack; "Always on" (`opencode-mem`,
`@tarquinen/opencode-dcp`);
"Enabled capabilities" (the optional allows); "Disabled by default (run `/project-add <name>`
to enable)"; the user's always-on instructions; plus:

## Capability inventory — READ THIS BEFORE ASSUMING SOMETHING IS MISSING
- `.opencode/AVAILABLE.md` lists EVERY plugin, MCP server and skill installed on this computer,
  each marked `[on]` or `[off]` for this project.
- Never conclude "not available" without checking that file first.

## Capabilities - AUTOMATIC
- EVERY SKILL IS ENABLED. All skills from `~/.config/opencode/skills/`, `~/.agents/skills/`,
  and every pack in `~/.config/opencode/skill-packs/` are already allowed for every agent and
  subagent in this project. Before improvising a procedure, check `.opencode/AVAILABLE.md` for a
  skill that already covers it and load it with the `skill` tool by ID. Never ask the user to
  enable a skill and never run `/project-add` for one.
- NEVER WORK BLIND OR DEGRADED: if a task would clearly go better with a capability that is
  `[off]`, say so in ONE line, name it from `.opencode/AVAILABLE.md`, enable it with
  `/project-add <name>`, and continue. Announcing and enabling beats silently substituting.
- MCP SERVERS ARE DORMANT, NOT LOADED. Every server is defined in the global config with
  `"enabled": false`: known and listable, zero tokens. An enabled one injects every tool schema
  it exposes into EVERY request. When a task needs one: say so in one line,
  `/project-mcp on <name>`, do the work, then `/project-mcp off <name>` in the same turn you
  report the task done. Never leave one on "just in case" and never enable one a task does not
  need.
- Enable only what you are about to use. When something stops being useful, offer
  `/project-remove <name>`.
- `opencode-mem` and `@tarquinen/opencode-dcp` are always on and are not removed without
  explicit insistence from the user. `opencode-swarm` is permanently removed (see the global
  AGENTS.md LOCKED OUT block) — never include it in a generated project.

## Session memory — AUTOMATIC (never wait to be asked)
- SESSION START: `.opencode/PROGRESS.md` is auto-loaded; open with one line confirming the
  goal + next action before doing any work. If the file is missing, create it.
- TWO FILES: PROGRESS.md is the <= 80 line briefing; PROGRESS-FULL.md is the uncapped history
  and is NOT auto-loaded. Write to both, read the second only when needed.
- AFTER EACH COMPLETED TASK: update Current state + Next and bump the `updated:` line (with the
  current model id) in PROGRESS.md — and append a detailed entry to the TOP of PROGRESS-FULL.md
  `## Task log` (files, commands + results, leftovers). Do not ask permission.
- CONTEXT MISSING OR SUSPICIOUS (thin summary, a decision with no rationale, unaccounted work,
  briefing and git disagree): read `.opencode/PROGRESS-FULL.md` FIRST, then act. Never guess and
  never ask the user to re-explain what is already written there.
- WHEN WORK IS INTERRUPTED or the user signals a handoff/model switch: run `/handoff`.
- IF THE FILES AND GIT DISAGREE: trust git, fix both files, and say what you corrected.
- COMMIT `.opencode/` with the project so memory survives clones.
- Manual fallbacks: `/progress` (status / record), `/resume` (cold start), `/handoff`.

## Working rules — AUTOMATIC (same force as above)
- VERIFY BEFORE "DONE": run the exact `test` / `lint` commands recorded in PROGRESS.md §Stack —
  never a guessed alternative. If they fail or cannot run, say so; never claim done untested.
- REUSE BEFORE ADDING: search the repo for an existing helper/type before writing a new one.
- SMALL COMMITS: one commit per completed task; message says what changed and why.
- LOCAL ONLY: never edit `~/.config/opencode/` from inside a project. Capability changes go
  through `/project-add` / `/project-remove`.
- NO SECRETS in tracked files — env vars only.
- Something looks off (checks failing, unknown tools, config suspect)? Run `/project-check`,
  then `/project-doctor`.

STEP 7 — REPORT
Print the on/off summary (and the two always-on items), state that config hot-reloads (no
restart needed), that skills are on demand — the project starts with none enabled and the agent
switches one on when a task needs it, then removes it — that
`.opencode/AVAILABLE.md` holds the full inventory, that MCP servers are the only thing an agent
enables mid-task with one line of notice, explain the two memory files (`.opencode/PROGRESS.md` =
auto-loaded briefing, capped at 80 lines, costs tokens every session; `.opencode/PROGRESS-FULL.md`
= detailed history, zero cost until read, used to recover missing context), that deleting
`.opencode/` resets the project, advise
committing `.opencode/` to git so memory travels with the repo, and list the commands:
`/progress`, `/handoff`, `/resume` (memory), `/project-check` (typecheck+lint+test),
`/project-doctor` (audit config + token cost), `/project-upgrade` (pick up newly installed
global capabilities), `/project-add`, `/project-remove`.

ALWAYS-ON (not a preset; written into every project; edit here to change the baseline)
- plugins: opencode-mem (cross-session memory),
  @tarquinen/opencode-dcp (context compression - compacts long sessions automatically)
  (opencode-swarm was removed 2026-11-23 at the user's request; never add it back)
- skills: ON DEMAND — `skill.use *` deny plus one allow per skill in use (normally none at
  scaffold time), and the `skill-packs` parent path. Never gated by the interview; the agent
  enables one when a task needs it and removes the allow when the task ends.
- MCP servers are never part of the baseline: every MCP installed in future is added to the
  global config as a DORMANT definition (`"enabled": false`) plus one entry in the registry in
  `commands/project-mcp.md`, and is activated per task with `/project-mcp on <name>`.

PERSISTENT PRESETS (edit this table to change presets; keys are offered in CALL B)
Presets select ONLY MCP servers and plugins: skills are on demand, so the skill lines below are
suggestions the agent enables per task, not switches.
- web       | Web / frontend / full-stack (browser + QA + design + ship)
            | mcp: kitesurf
            | plugins: (none)
- python    | Python services / scripts / data
            | mcp: (none)
            | plugins: (none)
- embedded  | Embedded firmware / PCB / hardware
            | mcp: (none)
            | plugins: C:/Users/Arfan Mahmood/.config/opencode-plugins/oh-my-embedded-v2,
                       C:/Users/Arfan Mahmood/.config/opencode-plugins/opencode-embedded-plugin
- ios       | iOS / SwiftUI apps (device QA, fix, design review)
            | mcp: (none)
            | plugins: (none)
- docs      | Documentation / writing / release notes / PDF
            | mcp: (none)
            | plugins: (none)

$ARGUMENTS
