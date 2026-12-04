# Contributing

Thanks for helping. The most valuable contributions are **protocol changes** — the markdown files
in `src/protocols/` are the product, and they are edited by real models on real projects.

## Ground rules

- One behaviour change per pull request. A protocol rewrite plus a README rewrite is two PRs.
- Never weaken a safety rule to make a demo pass. A patch that removes a verification step, a deny
  policy, or a "read the file before acting" instruction is a defect, however nice the transcript.
- Keep the plugin dependency-free. `@opencode/plugin` is provided by OpenCode at load time; do not
  add it (or anything else) to `dependencies`.
- Do not hard-code a machine path such as `C:/Users/<name>/...` into a bundled protocol. Use
  `~/.config/opencode/...` or a documented environment variable instead.

## Local checks

```sh
npm ci
node scripts/validate.mjs            # package manifest, protocol frontmatter, README sections
node scripts/sync-protocols.mjs --check   # local drift guard against ~/.config/opencode/commands
```

`--check` compares the bundled copies with *your* machine's commands directory, so it only makes
sense on a machine that has this kit installed. CI runs `scripts/validate.mjs` only.

## Changing a protocol

1. Edit the live command in `~/.config/opencode/commands/<name>.md` (that is where the kit is
   authored), then copy it into the repo with `node scripts/sync-protocols.mjs`.
2. Or edit `src/protocols/<name>.md` directly and reverse-copy it into your commands directory so
   the two stay identical.
3. Run `node scripts/sync-protocols.mjs --check` — it must report `Protocols in sync`.
4. Test it for real: point `plugins` at your checkout, run the command in a throwaway project, and
   say in the PR what the model actually did.

## Adding a command

1. Drop the markdown file in `src/protocols/<name>.md` with frontmatter:

   ```markdown
   ---
   description: "One line, imperative, shown in the slash-command list"
   subagent: false
   ---
   ```

2. Add the name to `KIT_COMMANDS` in `scripts/sync-protocols.mjs` so it is synced and checked.
3. List it in the `## Commands` table in `README.md`.
4. Run `node scripts/validate.mjs`.

## Reporting a bug

Include the OpenCode version, the Node version, the exact command, and the contents of the
generated `.opencode/opencode.jsonc` **with any private paths redacted**. A transcript beats a
description.

## License

By contributing you agree your work is released under the MIT license in [LICENSE](./LICENSE).
