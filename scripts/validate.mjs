#!/usr/bin/env node
/**
 * Dependency-free validation gate that works on any machine (and in CI).
 *
 *   node scripts/validate.mjs
 *
 * Checks what a consumer actually receives: the package manifest, the entrypoint, every bundled
 * protocol's frontmatter, and the README sections that must exist. It deliberately does NOT compare
 * against ~/.config/opencode/commands — that is a local drift check (scripts/sync-protocols.mjs
 * --check), not something CI can see.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const ok = [];

const fail = (message) => errors.push(message);
const pass = (message) => ok.push(message);

// --- package.json -------------------------------------------------------------------------
const pkgPath = join(ROOT, "package.json");
let pkg = null;
try {
  pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  pass("package.json parses");
} catch (error) {
  fail(`package.json does not parse: ${error.message}`);
}

if (pkg) {
  for (const field of ["name", "version", "description", "license", "repository", "homepage"]) {
    if (!pkg[field]) fail(`package.json is missing "${field}"`);
  }
  if (Array.isArray(pkg.keywords) && pkg.keywords.length >= 8) {
    pass(`package.json declares ${pkg.keywords.length} keywords`);
  } else {
    fail("package.json should declare at least 8 keywords (npm search discoverability)");
  }
  if (Array.isArray(pkg.files) && !pkg.files.includes("src")) {
    fail('package.json "files" must publish src/');
  }
  const entry = typeof pkg.exports === "string" ? pkg.exports : pkg.exports?.import ?? "";
  if (!entry) {
    fail("package.json has no exports entrypoint");
  } else if (!existsSync(join(ROOT, entry))) {
    fail(`exports entrypoint does not exist: ${entry}`);
  } else {
    pass(`entrypoint exists: ${entry}`);
  }
}

// --- bundled protocols --------------------------------------------------------------------
const protocolDir = join(ROOT, "src", "protocols");
if (!existsSync(protocolDir)) {
  fail("src/protocols/ is missing");
} else {
  const files = readdirSync(protocolDir).filter((file) => file.endsWith(".md"));
  if (files.length === 0) fail("src/protocols/ contains no markdown protocols");

  for (const file of files) {
    const text = readFileSync(join(protocolDir, file), "utf8");
    if (!text.startsWith("---")) {
      fail(`${file}: missing YAML frontmatter`);
      continue;
    }
    const end = text.indexOf("\n---", 3);
    if (end === -1) {
      fail(`${file}: frontmatter is not terminated`);
      continue;
    }
    const frontmatter = text.slice(3, end);
    if (!/^description:\s*\S/m.test(frontmatter)) {
      fail(`${file}: frontmatter has no description (used as the slash-command description)`);
    }
    if (frontmatter.length > 400) {
      fail(`${file}: frontmatter is ${frontmatter.length} chars, keep it under 400`);
    }
  }
  if (files.length > 0) pass(`${files.length} protocols have valid frontmatter`);
}

// --- README -------------------------------------------------------------------------------
const readmePath = join(ROOT, "README.md");
if (!existsSync(readmePath)) {
  fail("README.md is missing");
} else {
  const readme = readFileSync(readmePath, "utf8");
  const required = ["## Install", "## Commands", "## FAQ", "## License"];
  const missing = required.filter((heading) => !readme.includes(heading));
  if (missing.length > 0) fail(`README.md is missing sections: ${missing.join(", ")}`);
  if (!readme.startsWith("# opencode-project-kit")) fail("README.md must start with the repo title");
  const firstParagraph = readme.split("\n\n").slice(0, 6).join(" ");
  if (!/OpenCode/i.test(firstParagraph)) {
    fail("README.md should name OpenCode in its opening lines (search indexing)");
  }
  pass("README.md has the required sections");
}

// --- report -------------------------------------------------------------------------------
for (const message of ok) console.log(`ok    ${message}`);
for (const message of errors) console.error(`FAIL  ${message}`);

if (errors.length > 0) {
  console.error(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}
console.log(`\nAll checks passed (${ok.length}).`);
