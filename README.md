# opencode-project-kit

**Per-project scaffolding and persistent project memory for [OpenCode](https://opencode.ai) V2.**
A lean, opt-in OpenCode plugin that writes a project-local `opencode.jsonc` and `AGENTS.md`, keeps
MCP servers dormant until you need them, and remembers where you left off across model switches,
context compaction, and coming back a week later.

[![CI](https://github.com/arfan499/opencode-project-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/arfan499/opencode-project-kit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![OpenCode V2](https://img.shields.io/badge/opencode-v2-6e56cf)](https://opencode.ai)
[![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Runtime deps](https://img.shields.io/badge/runtime%20deps-0-success)](./package.json)
[![Last commit](https://img.shields.io/github/last-commit/arfan499/opencode-project-kit)](https://github.com/arfan499/opencode-project-kit/commits/main)

Most OpenCode installs accumulate plugins, MCP servers, and skills **globally**, so every one of
them costs tokens on every request, in every project. This kit does the opposite: a new project
starts with almost nothing enabled, you choose what it needs once, and the choice is written into
the project's own config so the rest of your machine does not leak in.

It also solves the other half of that problem — remembering where you were.

> **OpenCode V2 only.** Built on `Plugin.define` / `ctx.command.transform` / `ctx.session.hook`.
> V1 plugin signatures are not supported.

---

## Contents

- [Why this exists](#why-this-exists)
- [Features](#features)
- [Install](#install)
- [Quick start](#quick-start)
- [Commands](#commands)
- [What a scaffolded project looks like](#what-a-scaffolded-project-looks-like)
- [How token cost is controlled](#how-token-cost-is-controlled)
- [Options](#options)
- [FAQ](#faq)
- [How it compares](#how-it-compares)
- [Development](#development)
- [Publishing](#publishing)
- [Related](#related)
- [License](#license)

---

## Why this exists

Two problems, one kit.

**1. Global config leaks into every project.** Add a plugin once and it is in every session
forever; enable one MCP server and the full schema of every tool it exposes is injected into every
request (a single server can ship ~255 tool definitions). Token cost grows silently, and the model
starts with context it does not need.

**2. Agents forget the project between sessions.** After a compaction, a model switch, or a long
weekend, the agent re-reads the repo, re-derives the same conclusions, and asks questions you
already answered. Nothing records *where you were* or *what was decided*.

`opencode-project-kit` fixes both with files you commit next to the code: a deny-by-default
`.opencode/opencode.jsonc`, an inventory of the machine in `.opencode/AVAILABLE.md`, and a two-file
project memory (`PROGRESS.md` + `PROGRESS-FULL.md`) that survives model switching.

## Features

- **Project-local config, written for you.** `/project_new` interviews you, then generates
  `.opencode/opencode.jsonc` (OpenCode policies), `AGENTS.md`, `AVAILABLE.md`, `PROGRESS.md`, and
  `PROGRESS-FULL.md`. Nothing global is modified.
- **Deny-by-default token control.** Plugins and MCP servers are denied in the project config; one
  `allow` is written per capability you actually picked. Skills stay on demand.
- **Dormant MCP servers.** Every known server keeps a `"enabled": false` definition, so it costs
  **zero tokens** until `/project-mcp on <name>` flips it for the current project.
- **Two-file project memory.** `PROGRESS.md` is an auto-loaded briefing capped at 80 lines;
  `PROGRESS-FULL.md` is the uncapped history, read only when a detail is missing.
- **Model-switch safe.** `/handoff` rewrites state so a different model can continue cold;
  `/resume` reconciles the memory with git before touching anything.
- **Never blind.** `.opencode/AVAILABLE.md` inventories every plugin, MCP server, and skill on the
  machine as `[on]`, `[off]`, or `[dormant]`, so the agent reads it instead of quietly degrading.
- **Zero runtime dependencies.** OpenCode provides `@opencode/plugin` at load time, so
  `npm audit` reports nothing and there is no supply chain to review.
- **No duplicates.** Commands and rule injection are skipped when the same thing is already defined
  in `~/.config/opencode/commands/` or `AGENTS.md`.

## Install

**OpenCode V2** and **Node.js 20+** are required.

### From GitHub (works today)

```sh
opencode plugin add github:arfan499/opencode-project-kit
```

That is the OpenCode CLI plugin manager, so it installs globally; every project then has the
commands available. To keep the plugin to **one** project, add it to that project's
`.opencode/opencode.jsonc` (or root `opencode.jsonc`) instead:

```jsonc
{
  "plugins": ["C:/path/to/opencode-project-kit"]
}
```

### From npm

Once the package is published, a bare name is enough in any config:

```jsonc
{
  "plugins": ["opencode-project-kit"]
}
```

Config reloads on save — no restart. If you already keep the same protocol files in
`~/.config/opencode/commands/`, see coexistence below; nothing is registered twice.

### Coexistence with your global commands

If the same protocol files are also installed in `~/.config/opencode/commands/` (the original home
of this kit), you do **not** get duplicates: on startup the plugin lists the commands that are
already defined and skips those names. Either source wins cleanly — install the plugin globally
*and* keep the command files, or delete the files and let the plugin provide them.

The rule injection is deduplicated the same way: if a project's `AGENTS.md` already contains the
`Session memory` block, the plugin does not push its rules again.

## Quick start

1. Install the plugin (above) and let OpenCode reload.
2. `mkdir my-project && cd my-project`, then run `/project_new`.
3. Answer the interview: project info → preset → plugins/MCP → model. Everything else is written
   for you.
4. Start working. Session one ends with `/progress`; a week later `/resume` tells the next model
   exactly where you stopped.

## Commands

| Command | What it does |
| --- | --- |
| `/project_new` (alias `/new-project`) | Interviews you (project info → preset → plugins/MCP → model), then writes `.opencode/opencode.jsonc`, `.opencode/AVAILABLE.md`, `.opencode/PROGRESS.md`, `.opencode/PROGRESS-FULL.md`, and `AGENTS.md`. |
| `/project-add <name>` | Enable one plugin or MCP server in this project only. |
| `/project-remove <name>` | Disable one again in this project only. |
| `/project-mcp [on\|off\|list] <name>` | Activate an MCP server on demand, deactivate when done. Every server is defined but dormant (`enabled: false`) — zero tokens until switched on. |
| `/project-upgrade` | Pick up capabilities installed *after* the project was created (and detect dead ones). |
| `/project-check [fix]` | Run typecheck → lint → test serially using the commands recorded in `PROGRESS.md`. |
| `/project-doctor` | Read-only audit: policy order, dead allows, wiring, token cost, memory files. |
| `/init` | Add the project memory to an existing project. |
| `/progress [note]` | Briefing at a glance; with an argument, record progress in both memory files. |
| `/handoff` | Rewrite state so a different model can continue cold. |
| `/resume` | Read the memory, reconcile with git, brief you, ask before editing. |

Commands are markdown protocols. The plugin registers each bundled file as a slash command and
sends its body to the model — so a command is just a prompt you no longer have to retype. The
twelve protocols live in `src/protocols/*.md` and are plain text you can fork and edit.

## What a scaffolded project looks like

```
project/
├── AGENTS.md                    # rules for this project (committed)
└── .opencode/
    ├── opencode.jsonc           # deny-by-default allow-list (committed)
    ├── AVAILABLE.md             # inventory of the machine: [on]/[off]/[dormant] (committed)
    ├── PROGRESS.md              # briefing, <= 80 lines, AUTO-LOADED (committed)
    └── PROGRESS-FULL.md         # detailed history, never auto-loaded (committed)
```

### The two memory files

This is the part that makes model switching painless.

| | `PROGRESS.md` | `PROGRESS-FULL.md` |
| --- | --- | --- |
| Purpose | Where you are now | Everything that happened |
| Loaded | Automatically, every session (`instructions`) | Never — read on demand |
| Size | Hard cap 80 lines | Unbounded |
| Token cost | ~700–900 tokens per request | 0 until read |
| Written | After each task, automatically | After each task, automatically |
| Read when | Session start | A detail is missing, context was compacted, or the file and git disagree |

The briefing points at the history in its header, so a fresh model always knows the recovery path:

```
full: .opencode/PROGRESS-FULL.md — detailed history (not auto-loaded; read it when a detail here is missing)
```

Old session-log lines are moved *into* `PROGRESS-FULL.md` (under `## Archived session log`), not
deleted, once the briefing would exceed 80 lines.

## How token cost is controlled

### Deny by default, but never blind

`.opencode/opencode.jsonc` uses OpenCode policies:

```jsonc
{
  "policies": [
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "mcp.use", "resource": "*", "effect": "deny" },
    { "action": "skill.use", "resource": "*", "effect": "deny" }
    // ... followed by one allow per capability you enabled
  ],
  "skills": ["~/.config/opencode/skill-packs"]
}
```

Plugins and MCP servers are denied by default so the token cost stays flat. **Skills are on
demand**: the project starts with the `skill.use *` deny baseline and one `allow` per skill in use
(normally none at scaffold time). The agent enables a skill when a task needs it, says so in one
line, and removes the allow when the task is done — so an installed skill library never bills every
request. The `skills` array still lists `skill-packs`, so packs are discoverable the moment they are
switched on.

A project that cannot see what is installed will silently do worse work, so the scaffold also
writes `.opencode/AVAILABLE.md`: every plugin, MCP server, and skill on the machine, marked `[on]`
or `[off]`, and the rules tell the model to **read it before assuming something is missing** and to
enable what it needs with `/project-add` instead of degrading quietly.

### MCP servers are installed but dormant

Every MCP server this kit knows about is defined in the global config with `"enabled": false`. It is
listed and discoverable, and it costs **zero** tokens. That matters because an enabled server
injects the full schema of every tool it exposes into **every** request — one browser-automation
server alone ships ~255 tools.

`/project-mcp on <name>` activates one for the current project (definition + `mcp.use` allow + any
companion `instructions` path) and `/project-mcp off <name>` deactivates it again. The dormant
global definition stays behind as the catalogue, so a disabled server is always one command away.
`/project-mcp on <name> --global` flips it everywhere instead, and warns.

**Always on** in every project (not a choice, and `/project-remove` refuses them): `opencode-mem`
(cross-session memory) and `@tarquinen/opencode-dcp` (context compression).

### Presets

`/project_new` offers presets that pre-select a coherent set of plugins and MCP servers. Skills are
on demand, so presets do not gate them:

| Preset | Picks |
| --- | --- |
| `web` | MCP `kitesurf` (defined project-locally — no global server) |
| `python` | (nothing extra) |
| `embedded` | plugins `oh-my-embedded-v2`, `opencode-embedded-plugin` |
| `ios` | (nothing extra) |
| `docs` | (nothing extra) |

Presets are suggestions, not contracts — the interview shows the exact list and you can change any
of it.

## Options

```jsonc
{
  "plugins": [
    { "package": "opencode-project-kit", "options": { "commands": true, "rules": true } }
  ]
}
```

| Option | Default | Effect |
| --- | --- | --- |
| `commands` | `true` | Register the bundled slash commands. Names already defined elsewhere (e.g. the global commands directory) are skipped, so nothing is ever registered twice. |
| `rules` | `true` | For projects that already have `.opencode/PROGRESS.md` but no rules in `AGENTS.md`, inject a short memory-upkeep rule block per request (skipped when `AGENTS.md` already contains `Session memory`, so nothing is duplicated). |

## FAQ

### How do I stop OpenCode from loading every plugin and MCP server in every project?

Install this plugin and run `/project_new`. The scaffold writes a project-local
`.opencode/opencode.jsonc` with `plugin.use *` and `mcp.use *` set to `deny`, then one `allow` per
capability you actually chose. Nothing global changes, so the other projects on your machine are
unaffected.

### How do I make OpenCode remember my project between sessions?

The scaffold writes two files: `.opencode/PROGRESS.md`, a briefing auto-loaded every session via
`instructions` and hard-capped at 80 lines, and `.opencode/PROGRESS-FULL.md`, an uncapped history
that is never auto-loaded. The briefing names the history file, so a fresh model knows exactly
where to look when a detail is missing.

### What is the difference between `PROGRESS.md` and `PROGRESS-FULL.md`?

`PROGRESS.md` is *where you are now* — it costs tokens on every request, so it is capped at 80
lines. `PROGRESS-FULL.md` is *everything that happened* — zero cost until read, and the recovery
source after a compaction or a model switch. Old session-log lines move into the full file rather
than being deleted.

### What happens when I switch models mid-project?

Nothing is lost. Run `/handoff` before the switch: it rewrites the briefing with the current state,
the decisions, and the next action, tagged with the model id. `/resume` in the new session
reconciles that state with git and briefs the new model before anyone edits a file.

### How do I add an MCP server to one project only?

`/project-mcp on <name>` writes the server definition, the `mcp.use` allow, and any companion
`instructions` path into the current project only. `/project-mcp off <name>` reverses it. The
dormant global definition stays in the catalogue, so it is always one command away.

### Will this overwrite my global OpenCode config?

No. `/project_new` writes `.opencode/opencode.jsonc` and `AGENTS.md` inside the project. The only
global state this kit deliberately touches is the dormant (`"enabled": false`) MCP definitions it
catalogues, and `/project-mcp ... --global` warns before changing anything globally.

### Does this work with Claude Code, Cursor, or Codex?

No — the plugin API it uses (`Plugin.define`, `ctx.command.transform`, `ctx.session.hook`) is
OpenCode V2 specific. The *patterns* transfer: a committed `AGENTS.md`, a short auto-loaded briefing
plus a long history file, and a per-project deny-by-default config are portable. The `AGENTS.md`
half is read by other tools that follow the [AGENTS.md](https://agents.md) convention.

### Which OpenCode version do I need?

OpenCode **V2**. V1 plugin signatures are not supported. Node.js 20 or newer is required to run the
bundled scripts.

### Do I need to `npm install` anything?

No runtime dependencies. OpenCode provides `@opencode/plugin` at load time, and the bundled commands
are markdown. `npm install` is only needed when you clone the repo to develop the plugin.

### Is it free?

Yes — MIT licensed. Fork it, change the protocols, ship it. Keep the copyright notice and the
license text, and understand it comes with no warranty.

## How it compares

| | opencode-project-kit | Plain `AGENTS.md` | Global OpenCode config |
| --- | --- | --- | --- |
| Per-project config | Yes, generated | Hand-written | No — leaks everywhere |
| Project memory across sessions | Two-file, auto-loaded briefing + uncapped history | Whatever you remember to write | None |
| Token cost control | Deny-by-default policies, on-demand skills | None | Grows with every plugin |
| MCP on demand | `/project-mcp on` / `off` | Manual edit each time | Always on, always billed |
| Capability inventory | `.opencode/AVAILABLE.md` | — | — |
| Model-switch handoff | `/handoff`, `/resume` | Rewrite the file by hand | None |

## Development

```sh
git clone https://github.com/arfan499/opencode-project-kit
cd opencode-project-kit
npm install
```

The command texts live in `src/protocols/*.md`. To refresh them from a local OpenCode install:

```sh
node scripts/sync-protocols.mjs          # copy from ~/.config/opencode/commands
node scripts/sync-protocols.mjs --check  # fail when the copies are stale
```

`--check` compares against your machine's `~/.config/opencode/commands/`, so it is a local drift
guard, not a CI gate. Test against a live install by pointing `plugins` at the checkout directory
and running `/project_new` in a throwaway folder.

## Publishing

```sh
npm publish
git add . && git commit -m "release: v0.1.x"
git push origin main
```

Then anyone can install it with `"plugins": ["opencode-project-kit"]`.

## Related

- [OpenCode](https://opencode.ai) — the agent this plugin extends.
- [AGENTS.md](https://agents.md) — the open convention for repository-level agent instructions.
- [opencode-project-kit issues](https://github.com/arfan499/opencode-project-kit/issues) — bugs,
  protocol ideas, and "this did not work in my project" reports.

## Contributing

Issues and pull requests are welcome. Protocol changes are the interesting ones: keep them plain
markdown, keep them tool-agnostic where possible, and run `node scripts/sync-protocols.mjs --check`
before opening the PR. Details are in [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT — see [LICENSE](./LICENSE). Use it, fork it, ship it, sell it; just keep the copyright notice
and the license text, and understand it comes with no warranty.
