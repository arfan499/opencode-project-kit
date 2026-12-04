---
description: "Audit this project's .opencode setup: config validity, policy order, dead allows, token cost (/project-doctor)"
subagent: false
---
READ-ONLY audit. Change nothing unless the user asks after seeing the report.

1. LOCATE the project config, first match wins: `.opencode/opencode.jsonc`,
   `.opencode/opencode.json`, `opencode.jsonc`, `opencode.json`.
   None found -> "not configured here; run `/project_new`" and stop.
2. PARSE it. If invalid JSON/JSONC, report the failing line and stop — nothing else is meaningful.
3. POLICY ORDER: within each `*.use` category, the `deny *` statement must come BEFORE its
   `allow` lines (last match wins). A category with `allow` lines but no preceding `deny *` is
   WIDE OPEN — flag it loudly. An `allow` shadowed by a later `deny` is silently dead — flag it.
   The skills category has the normal shape: `skill.use *` = deny, then one allow per skill in
   use. Do not flag that as "wide open". DO flag: a blanket skills `allow *` (that advertises all
   ~260 and bills every request), a per-skill `deny` (not how a skill is switched off), or a
   per-skill allow placed before the `deny *`.
4. RESOURCE EXISTENCE — check every `allow` against the real global inventory:
   - `plugin.use` absolute path -> that directory / package must exist on disk
   - `plugin.use` npm name -> must appear, unversioned, in the global plugin list
     (`@latest` / `@x.y.z` stripped)
   - `mcp.use` -> name must exist under `mcp` in the global config, OR be defined in this
     project's own `mcp` block (project-local servers such as `kitesurf` are legitimate)
   - `skill.use` `*` -> in the skills category this is the `deny *` baseline. Verify the project's
     `skills` array lists `C:/Users/Arfan Mahmood/.config/opencode/skill-packs` so packs are
     discoverable when enabled. A per-skill `allow` resource must exist as a directory under
     `~/.config/opencode/skills/`, `~/.agents/skills/`, or `~/.config/opencode/skill-packs/`
     (packs may be nested, e.g. `FpgaSkills/skills/<id>`).
   Anything unmatched is a DEAD ALLOW: the capability is denied with no error anywhere. Report as
   "typo suspect" with the closest real name if there is one.
4b. GLOBAL MCP MUST STAY DORMANT: every entry under `mcp` in the GLOBAL config must carry
   `"enabled": false`. A globally enabled MCP bills every project on every request — report it
   as the top defect and offer `/project-mcp off <name> --global`. Also flag a `mcp.use` allow
   here for a server that is dormant in every config: it un-blocks nothing (`dead allow`).
5. WIRING: `.opencode/PROGRESS.md` must be listed in `instructions` AND exist on disk. Report the
   `updated:` age in days (a stale file means memory is lying to every new session).
   `.opencode/PROGRESS-FULL.md` must exist, must NOT be in `instructions` (it is the zero-token
   backup), and the briefing's header must point at it. Missing backup = no recovery path after
   context loss: flag it and offer `/progress` (which creates it) — never write it yourself here.
   Also flag a briefing over 80 lines (the cap is what keeps the auto-load cheap).
6. `AGENTS.md` must contain the "Session memory — AUTOMATIC" block; if missing, call it a stale
   project and note that an older scaffold wrote the passive version.
7. ALWAYS-ON + INVENTORY: `opencode-mem` and `@tarquinen/opencode-dcp` must each have an `allow`
   here (the persistent baseline) — flag a missing one as a regression. The skills baseline is
   `skill.use *` = deny plus the `.../skill-packs` entry in `skills`: flag either missing as a
   regression. A blanket skills `allow *` is also a finding — it advertises all ~260 skills.
   `opencode-swarm` must NOT appear anywhere (policies,
   AVAILABLE.md, plugin lists): flag it as a regression if it does.
   `.opencode/AVAILABLE.md`
   must exist and mention every capability that has an `allow`; a stale inventory date or a
   capability missing from it means the project is working blind — flag it.
8. TOKEN COST — count what loads on EVERY request here: instruction files (+approx lines), skills
   enabled, plugins enabled, MCP servers enabled (each server injects its full tool schema).
   Skills are advertised one line each (`id` + `name` + `description`) on every step, so ~270
   enabled skills is a real per-request cost — report the count, but never propose disabling the
   library wholesale; `metadata.opencode/autoinvoke: false` on a rarely used skill is the lever
   if the user wants fewer advertisements.
   Flag any enabled capability that this repo shows no sign of ever using as a removal candidate.
9. Output a compact table, then ONE `Next:` line naming the single most important defect. Never
   auto-fix; never touch the global config.

$ARGUMENTS
