# Security policy

## Supported versions

The latest published release on the `main` branch. This is a small plugin with no runtime
dependencies; there are no long-lived support branches.

## Reporting a vulnerability

**Do not open a public issue.** Use GitHub's private reporting:
<https://github.com/arfan499/opencode-project-kit/security/advisories/new>

Please include:

- what an attacker can do, and from where (a project you opened? a protocol file? the config the
  scaffold writes?);
- the smallest reproduction — the command, the generated `.opencode/opencode.jsonc`, and the
  OpenCode version;
- whether the issue is in the plugin runtime (`src/index.ts`), a bundled protocol
  (`src/protocols/*.md`), or the sync/validate scripts.

Expect an acknowledgement within a few days. Fixes ship as a patch release, and the advisory is
published once a release is out.

## Scope worth knowing about

This kit writes configuration into the project it runs in. The attacker-controlled surface is:

- **A project's own `.opencode/opencode.jsonc` / `AGENTS.md`.** Treat a cloned repository like any
  other code you run: read those files before running `/project_new`, `/resume`, or any protocol
  inside it.
- **Bundled protocol text.** Protocols are prompts, not privileged code. A malicious or careless
  protocol can still instruct a model to do the wrong thing, which is why changes to them are
  reviewed like code.
- **MCP server definitions.** Enabling one injects that server's tool schemas into every request.
  Prefer `/project-mcp on` (project-scoped) over `--global`.

Out of scope: the behaviour of third-party plugins, MCP servers, or models you enable. Report those
to their maintainers.
