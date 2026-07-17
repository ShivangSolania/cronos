#!/usr/bin/env bun
/**
 * scripts/rebrand.ts — Commit 1 rebrand script
 *
 * Renames every oh-my-pi / omp / robomp token in the repo to its
 * cronos / robocronos equivalent, renames the physical CLI entry-point
 * and the python/robomp subsystem directory, then regenerates bun.lock.
 *
 * Usage:
 *   bun scripts/rebrand.ts            # dry run  (default, safe to run any time)
 *   bun scripts/rebrand.ts --apply    # real run  (makes changes on disk)
 *
 * Security constraints honoured:
 *   - Never touches .git/, .env, .env.*, *secret*, *credential*, *.key
 *   - Excludes .agents/, AGENTS.md (root), LICENSE, graphify-out/
 *   - Never runs bun publish / npm publish / git push
 *   - Does not commit anything
 *
 * Fixes applied after Opus review of the first dry run (2026-07-05):
 *   1. omp.sh is now SHIELDED from the generic rename and reported under
 *      "Flagged for manual review" instead of silently becoming cronos.sh —
 *      the plan says this should become the GitHub repo URL or be dropped,
 *      a domain you don't own either way, and that's a human decision.
 *   2. \b(robomp)\b / \b(omp)\b used JS's default word-boundary, where `_`
 *      counts as a word character — so ROBOMP_INTEGRATION and omp_local.py
 *      were silently skipped (confirmed by testing, not just suspected).
 *      Replaced with explicit (?<![A-Za-z0-9]) / (?![A-Za-z0-9]) lookaround
 *      so underscores act as separators while letter/digit adjacency still
 *      blocks false positives like prompt/component/accomplish/accompany.
 *      This shared regex is now used in BOTH the content rules and the
 *      filename-rename logic, instead of two separately hand-maintained
 *      copies that could silently drift apart.
 *   3. dist/ is now excluded as a generated tree (like node_modules/, target/)
 *      instead of having dist/omp.exe manually renamed — it should regenerate
 *      under the new name from the (now-renamed) build config on next build.
 *   4-6. omp-protocol.ts, the ci.yml runner label, and the pi-shell minimizer
 *      test fixtures can't be resolved by regex alone (external protocol
 *      registration, live CI infra, and legacy-vs-current test intent all
 *      require human judgment) — printed as an explicit manual checklist at
 *      the end of every run instead of silently doing something possibly
 *      wrong.
 *
 * Fix applied after discovering the script rebranded ITSELF on real --apply
 * (2026-07-06):
 *   7. There was no self-exclusion. This file's own source necessarily
 *      contains the literal strings "omp", "robomp", and "oh-my-pi" — that's
 *      what a search-and-replace script's patterns look like — so Stage 1
 *      rewrote its own regex definitions in place. The rule meant to find
 *      "robomp" ended up searching for "robocronos" instead (and same for
 *      bare "omp"), silently neutering two of the six rules the moment the
 *      script ran for real. Fixed by excluding this file's own resolved path
 *      from every stage (content scan, rename, directory walk) — see
 *      SELF_PATH below. If you only patch one thing on an already-corrupted
 *      checkout, restore this file from the version below first; the rest of
 *      the repo was very likely rebranded correctly regardless, since a
 *      running process keeps the original in-memory regex objects for the
 *      whole run — only the on-disk copy of this file was affected.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { $ } from "bun";

// ─── Configuration ────────────────────────────────────────────────────────────

const ROOT = path.resolve(import.meta.dir, "..");
const DRY = !Bun.argv.includes("--apply");

// This file's own absolute path. Must be excluded from every stage below —
// its source necessarily contains the literal strings "omp"/"robomp"/
// "oh-my-pi" as regex patterns, and without this the script rewrites its
// own rules mid-rebrand (confirmed: this happened on the first real --apply
// run, see the changelog above).
const SELF_PATH = path.resolve(import.meta.path ?? path.join(import.meta.dir, "rebrand.ts"));

if (DRY) {
	console.log("🔍  DRY RUN — no files will be changed. Pass --apply to execute.\n");
} else {
	console.log("🔧  APPLY mode — changes will be written to disk.\n");
}

// ─── Excluded path matchers ───────────────────────────────────────────────────

/**
 * Returns true when a file/directory absolute path should be completely
 * skipped by the rebrand (never read, never renamed, never written).
 */
function isExcluded(abs: string): boolean {
	// Never read, rename, or write this script's own file. See changelog #7 —
	// this is what caused the self-corruption bug on the first real run.
	if (path.resolve(abs) === SELF_PATH) {
		return true;
	}

	const rel = path.relative(ROOT, abs).replace(/\\/g, "/");

	// Hard security exclusions — never touch these
	if (
		rel.startsWith(".git/") ||
		rel === ".git" ||
		/\.env(\.|$)/.test(path.basename(abs)) ||
		/secret|credential/i.test(path.basename(abs)) ||
		abs.endsWith(".key")
	) {
		return true;
	}

	// Policy exclusions from the implementation plan
	if (
		rel.startsWith(".agents/") ||
		rel === ".agents" ||
		rel === "AGENTS.md" ||
		rel === "LICENSE" ||
		rel.startsWith("graphify-out/") ||
		rel === "graphify-out"
	) {
		return true;
	}

	// Generated / binary trees — skip silently.
	// dist/ added after review: packages/coding-agent/dist/omp.exe was being
	// hand-renamed to cronos.exe, but dist/ is build output — it should
	// regenerate under the correct name from the renamed build config on the
	// next `bun run build:native`, not be patched in place.
	if (
		rel.startsWith("node_modules/") ||
		rel.startsWith("target/") ||
		rel.startsWith("dist/") ||
		/\/dist\//.test(`/${rel}/`) ||
		rel === ".omp" ||
		rel.startsWith(".omp/") // repo-local .omp dir (not a rename target)
	) {
		return true;
	}

	// Skip the lockfile itself (it will be regenerated, not text-replaced)
	if (rel === "bun.lock" || rel === "bun.lockb") {
		return true;
	}

	return false;
}

// ─── Shared word-boundary regexes ──────────────────────────────────────────────
//
// JS's \b treats `_` as a word character, so `\bROBOMP\b` does NOT match
// inside "ROBOMP_INTEGRATION" (no boundary between P and _) and `\bomp\b`
// does NOT match the start of "omp_local.py". That silently skipped real
// rename targets in the first dry run.
//
// Fix: use explicit lookbehind/lookahead against [A-Za-z0-9] only, so `_`
// is treated as a separator (matches) while adjacent letters/digits still
// block false positives like prompt / component / accomplish / accompany.
//
// These are defined ONCE and reused by both the content rules below and the
// filename-rename logic, so the two can't silently drift apart the way the
// original script's duplicated inline regex chains could.

const NOT_ALNUM_BEFORE = "(?<![A-Za-z0-9])";
const NOT_ALNUM_AFTER = "(?![A-Za-z0-9])";

const ROBOMP_RE = new RegExp(`${NOT_ALNUM_BEFORE}(robomp)${NOT_ALNUM_AFTER}`, "gi");
const OMP_RE = new RegExp(`${NOT_ALNUM_BEFORE}(omp)${NOT_ALNUM_AFTER}`, "gi");

/** Restore the capitalisation of the original match to the replacement token. */
function matchCase(original: string, replacement: string): string {
	if (original === original.toUpperCase()) return replacement.toUpperCase();
	if (original[0] === original[0].toUpperCase()) {
		return replacement[0].toUpperCase() + replacement.slice(1);
	}
	return replacement;
}

// ─── Flagged-domain shielding (omp.sh) ─────────────────────────────────────────
//
// The plan says the omp.sh homepage/links should become the GitHub repo URL
// or be dropped — NOT mechanically swapped to "cronos.sh", which is just as
// unowned a domain and could even be squatted by someone else, producing a
// broken or misleading link. That's a judgment call, not a mechanical rename,
// so instead of letting OMP_RE catch it, we shield it with a sentinel before
// running the rules, then restore the ORIGINAL text and record every hit for
// a manual-review report.

const FLAGGED_DOMAIN_RE = /\bomp\.sh\b/gi;
const SENTINEL_PREFIX = "\u0000REBRAND_KEEP:";
const SENTINEL_RE = new RegExp(`${SENTINEL_PREFIX}([0-9a-f]+)\u0000`, "g");

const flaggedDomainHits: Array<{ file: string; line: number; text: string }> = [];

function shieldFlaggedDomains(content: string, relPath: string): string {
	const lines = content.split("\n");
	return lines
		.map((line, idx) => {
			if (!FLAGGED_DOMAIN_RE.test(line)) return line;
			FLAGGED_DOMAIN_RE.lastIndex = 0;
			flaggedDomainHits.push({ file: relPath, line: idx + 1, text: line.trim().slice(0, 160) });
			return line.replace(FLAGGED_DOMAIN_RE, (m) => `${SENTINEL_PREFIX}${Buffer.from(m).toString("hex")}\u0000`);
		})
		.join("\n");
}

function unshieldFlaggedDomains(content: string): string {
	return content.replace(SENTINEL_RE, (_m, hex) => Buffer.from(hex, "hex").toString("utf8"));
}

// ─── Text replacement rules ────────────────────────────────────────────────────
//
// Order matters: more-specific patterns go first so a broad replacement
// doesn't clobber a narrower one. Run AFTER domain-shielding, so omp.sh
// is protected from rule 6 below.

type Rule = [RegExp, string | ((match: string) => string)];

const TEXT_RULES: Rule[] = [
	// 1. npm scope: @oh-my-pi → @cronos
	[/@oh-my-pi\//g, "@cronos/"],

	// 2. Bare package/repo name: oh-my-pi → cronos (not prefixed by @)
	[/(?<!@)oh-my-pi/g, "cronos"],

	// 3. Dot-directory: .omp → .cronos  (only when preceded by / ~ or space/quote/start)
	//    Matches "~/.omp", "path/.omp", etc. but NOT "omp" as a standalone token.
	[/((?:^|[\s"'`(,=])\~?\/?)\.omp\b/gm, (m) => m.replace(".omp", ".cronos")],

	// 4. Env-var prefix: OMP_ → CRONOS_  (word boundary not needed; _ already acts as one)
	[/\bOMP_/g, "CRONOS_"],

	// 5. robomp → robocronos  (case-preserving, whole-token — see NOT_ALNUM_* above)
	[ROBOMP_RE, (m) => matchCase(m, "robocronos")],

	// 6. omp → cronos  (case-preserving, whole-token — see NOT_ALNUM_* above)
	//    Applied after robomp so we don't split "robomp" into "ro" + "cronos".
	//    omp.sh is pre-shielded above so it never reaches this rule.
	[OMP_RE, (m) => matchCase(m, "cronos")],
];

// ─── File-system walk ─────────────────────────────────────────────────────────

function* walkFiles(dir: string): Generator<string> {
	let entries: fs.Dirent[];
	try {
		entries = fs.readdirSync(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries) {
		const abs = path.join(dir, entry.name);
		if (isExcluded(abs)) continue;
		if (entry.isDirectory()) {
			yield* walkFiles(abs);
		} else if (entry.isFile() || entry.isSymbolicLink()) {
			yield abs;
		}
	}
}

// ─── Text replacement ─────────────────────────────────────────────────────────

/**
 * Applies domain-shielding + all TEXT_RULES to `content` and returns the
 * result. Returns null when nothing changed.
 */
function applyRules(content: string, relPath: string): string | null {
	const shielded = shieldFlaggedDomains(content, relPath);
	let out = shielded;
	for (const [re, repl] of TEXT_RULES) {
		if (typeof repl === "string") {
			out = out.replace(re, repl);
		} else {
			out = out.replace(re, repl as (m: string) => string);
		}
	}
	out = unshieldFlaggedDomains(out);
	const original = unshieldFlaggedDomains(shielded); // normalises for comparison
	return out === original ? null : out;
}

// ─── Rename helper ────────────────────────────────────────────────────────────

/**
 * Compute the rebranded version of an absolute file path.
 * Returns null when no rename is needed.
 */
function renamedPath(abs: string): string | null {
	const rel = path.relative(ROOT, abs).replace(/\\/g, "/");

	// Hard-wired renames specified in the implementation plan
	// (these must be checked before the generic rename logic below)

	// packages/coding-agent/scripts/omp  →  …/cronos
	if (rel === "packages/coding-agent/scripts/omp") {
		return path.join(ROOT, "packages/coding-agent/scripts/cronos");
	}

	// packages/coding-agent/scripts/omp.ts  →  …/cronos.ts
	if (rel === "packages/coding-agent/scripts/omp.ts") {
		return path.join(ROOT, "packages/coding-agent/scripts/cronos.ts");
	}

	// Dockerfile.robomp  →  Dockerfile.robocronos
	if (rel === "Dockerfile.robomp") {
		return path.join(ROOT, "Dockerfile.robocronos");
	}

	// Dockerfile.robomp.dockerignore  →  Dockerfile.robocronos.dockerignore
	if (rel === "Dockerfile.robomp.dockerignore") {
		return path.join(ROOT, "Dockerfile.robocronos.dockerignore");
	}

	// Generic rename: any path segment containing oh-my-pi / omp / robomp
	// (robomp first so it isn't split). Uses the SAME shared regexes as the
	// content rules above — previously this was a second, hand-duplicated
	// \b-based chain that could drift out of sync with TEXT_RULES; it had
	// the identical underscore bug (omp_local.py was silently skipped).
	const basename = path.basename(abs);
	let renamed = basename
		.replace(/@oh-my-pi\//g, "@cronos/")
		.replace(/(?<!@)oh-my-pi/g, "cronos")
		.replace(ROBOMP_RE, (m) => matchCase(m, "robocronos"))
		.replace(OMP_RE, (m) => matchCase(m, "cronos"));

	if (renamed !== basename) {
		return path.join(path.dirname(abs), renamed);
	}

	return null;
}

// ─── Directory rename helpers ─────────────────────────────────────────────────

/**
 * Return the list of directories (deepest first) that need renaming.
 * We collect these separately from file renames to handle them after
 * all file content is updated.
 */
function collectDirRenames(dir: string): Array<{ from: string; to: string }> {
	const result: Array<{ from: string; to: string }> = [];

	function walk(d: string): void {
		if (isExcluded(d)) return;
		let entries: fs.Dirent[];
		try {
			entries = fs.readdirSync(d, { withFileTypes: true });
		} catch {
			return;
		}
		for (const e of entries) {
			const abs = path.join(d, e.name);
			if (isExcluded(abs)) continue;
			if (e.isDirectory()) {
				walk(abs); // depth-first so children are renamed before parents
				const renamed = renamedPath(abs);
				if (renamed) result.push({ from: abs, to: renamed });
			}
		}
	}
	walk(dir);

	// python/robomp → python/robocronos  (explicit whole-directory rename)
	const robompDir = path.join(ROOT, "python/robomp");
	if (fs.existsSync(robompDir)) {
		// Only add if not already captured by the generic walk
		const already = result.some((r) => r.from === robompDir);
		if (!already) {
			result.push({ from: robompDir, to: path.join(ROOT, "python/robocronos") });
		}
	}

	return result;
}

// ─── Inventory tracking ────────────────────────────────────────────────────────

interface FileContentChange {
	kind: "content";
	path: string;
	matchCount: number;
	preview: string[]; // up to 5 changed lines (before → after)
}

interface FileRename {
	kind: "rename";
	from: string;
	to: string;
}

interface DirRename {
	kind: "dir-rename";
	from: string;
	to: string;
}

type Change = FileContentChange | FileRename | DirRename;

const changes: Change[] = [];

// ─── Stage 1 — Scan file contents ─────────────────────────────────────────────

console.log("━━━ Stage 1: File content scan ━━━\n");

for (const abs of walkFiles(ROOT)) {
	// Skip binary files (heuristic: check first 4 KiB for null bytes)
	let raw: Buffer;
	try {
		raw = fs.readFileSync(abs);
	} catch {
		continue;
	}
	const probe = raw.slice(0, 4096);
	if (probe.includes(0)) continue; // binary — skip

	const original = raw.toString("utf8");
	const rel = path.relative(ROOT, abs).replace(/\\/g, "/");
	const replaced = applyRules(original, rel);
	if (replaced === null) continue; // nothing changed

	// Count matches across all rules (post-shielding, so omp.sh isn't counted
	// as a "match" here — it's reported separately below)
	const shielded = shieldFlaggedDomains(original, rel);
	let matchCount = 0;
	for (const [re] of TEXT_RULES) {
		const matches = shielded.match(new RegExp(re.source, re.flags));
		matchCount += matches?.length ?? 0;
	}

	// Collect up to 5 differing lines for the preview
	const origLines = original.split("\n");
	const replLines = replaced.split("\n");
	const preview: string[] = [];
	for (let i = 0; i < origLines.length && preview.length < 5; i++) {
		if (origLines[i] !== replLines[i]) {
			preview.push(
				`  L${i + 1}:  - ${origLines[i].trim().slice(0, 120)}\n       + ${replLines[i].trim().slice(0, 120)}`,
			);
		}
	}

	changes.push({ kind: "content", path: rel, matchCount, preview });

	if (DRY) {
		console.log(`  [content] ${rel}  (${matchCount} match${matchCount === 1 ? "" : "es"})`);
		for (const line of preview) console.log(line);
	} else {
		fs.writeFileSync(abs, replaced, "utf8");
		console.log(`  ✔  updated ${rel}  (${matchCount} match${matchCount === 1 ? "" : "es"})`);
	}
}

// ─── Stage 2 — File renames ────────────────────────────────────────────────────

console.log("\n━━━ Stage 2: File renames ━━━\n");

for (const abs of walkFiles(ROOT)) {
	const renamed = renamedPath(abs);
	if (!renamed) continue;

	const from = path.relative(ROOT, abs).replace(/\\/g, "/");
	const to = path.relative(ROOT, renamed).replace(/\\/g, "/");
	changes.push({ kind: "rename", from, to });

	if (DRY) {
		console.log(`  [rename]  ${from}  →  ${to}`);
	} else {
		fs.mkdirSync(path.dirname(renamed), { recursive: true });
		fs.renameSync(abs, renamed);
		console.log(`  ✔  renamed ${from}  →  ${to}`);
	}
}

// ─── Stage 3 — Directory renames (deepest first) ──────────────────────────────

console.log("\n━━━ Stage 3: Directory renames ━━━\n");

const dirRenames = collectDirRenames(ROOT);
for (const { from, to } of dirRenames) {
	const relFrom = path.relative(ROOT, from).replace(/\\/g, "/");
	const relTo = path.relative(ROOT, to).replace(/\\/g, "/");
	changes.push({ kind: "dir-rename", from: relFrom, to: relTo });

	if (DRY) {
		console.log(`  [dir]     ${relFrom}  →  ${relTo}`);
	} else {
		fs.renameSync(from, to);
		console.log(`  ✔  dir renamed ${relFrom}  →  ${relTo}`);
	}
}

// ─── Stage 4 — Lockfile regeneration ──────────────────────────────────────────

console.log("\n━━━ Stage 4: Lockfile regeneration ━━━\n");

if (DRY) {
	console.log("  [lockfile] Would delete bun.lock then run `bun install`");
} else {
	const lockPath = path.join(ROOT, "bun.lock");
	if (fs.existsSync(lockPath)) {
		fs.unlinkSync(lockPath);
		console.log("  ✔  deleted bun.lock");
	}
	const result = await $`bun install`.cwd(ROOT).nothrow();
	if (result.exitCode === 0) {
		console.log("  ✔  bun install completed");
	} else {
		console.error("  ✘  bun install failed — check output above");
		process.exit(1);
	}
}

// ─── Stage 5 — Legacy ~/.omp → ~/.cronos startup code ─────────────────────────
//
// This stage does NOT run as part of the script itself — it documents the
// startup shim that must be added to the application's early-boot path
// (e.g., packages/utils/src/dirs.ts or packages/coding-agent/src/config.ts).
//
// The shim is emitted here as a ready-to-paste code block so it travels
// with the rebrand commit:

const STARTUP_SHIM = `
// ─── Legacy ~/.omp → ~/.cronos one-time migration (added by scripts/rebrand.ts) ───
//
// If the user has an existing ~/.omp directory but no ~/.cronos yet, copy it
// once on first launch so no config/state is silently lost.  The original is
// intentionally left in place (do not delete it).
import * as os from "node:os";
import * as fs from "node:fs";
import * as path from "node:path";

export function migrateLegacyOmpConfig(): void {
  const home = os.homedir();
  const legacy = path.join(home, ".omp");
  const newDir = path.join(home, ".cronos");

  if (!fs.existsSync(newDir) && fs.existsSync(legacy)) {
    try {
      fs.cpSync(legacy, newDir, { recursive: true });
      // Use process.stderr so the notice appears even when TUI is not yet up.
      process.stderr.write(
        "[cronos] Config migrated from ~/.omp to ~/.cronos (original preserved).\\n",
      );
    } catch (err) {
      process.stderr.write(
        \`[cronos] Warning: could not migrate ~/.omp → ~/.cronos: \${err}\`,
      );
    }
  }
}
`;

console.log("\n━━━ Stage 5: Legacy config-migration shim ━━━\n");
console.log(
	"  The following startup shim should be added to packages/utils/src/dirs.ts",
);
console.log("  (or packages/coding-agent/src/config.ts) as a separate PR step:\n");
console.log(STARTUP_SHIM);

// ─── Flagged for manual review ─────────────────────────────────────────────────

console.log("\n━━━ Flagged for manual review (NOT changed by this script) ━━━\n");

if (flaggedDomainHits.length === 0) {
	console.log("  No omp.sh references found.");
} else {
	console.log(
		"  omp.sh references below were left EXACTLY as-is. Per the plan, these\n" +
		"  should become the GitHub repo URL or be dropped — not mechanically\n" +
		"  renamed to another domain you don't own:\n",
	);
	for (const hit of flaggedDomainHits) {
		console.log(`  - ${hit.file}:${hit.line}  ${hit.text}`);
	}
}

console.log(
	"\n  The following need a human decision this script cannot make safely —\n" +
	"  confirm each before merging, even though nothing below was auto-changed:\n" +
	"  1. packages/coding-agent/src/internal-urls/omp-protocol.ts — confirm this\n" +
	"     is purely internal routing and not registering an OS-level omp://\n" +
	"     URL scheme handler that something outside this repo depends on.\n" +
	"  2. .github/workflows/ci.yml — the \"omp-kata\" runner label text will be\n" +
	"     renamed to \"cronos-kata\", but that does NOT rename the actual\n" +
	"     self-hosted GitHub Actions runner. Update the runner's registered\n" +
	"     label too, or CI will stop finding a matching runner.\n" +
	"  3. crates/pi-shell/src/minimizer/filters/{bun,git}.rs test fixtures —\n" +
	"     confirm whether these test recognition of LEGACY-format input\n" +
	"     (fixture content should probably stay old-named) vs. CURRENT\n" +
	"     behavior (renaming is correct) before accepting the diff there.\n",
);

// ─── Summary ──────────────────────────────────────────────────────────────────

const contentCount = changes.filter((c) => c.kind === "content").length;
const fileRenameCount = changes.filter((c) => c.kind === "rename").length;
const dirRenameCount = changes.filter((c) => c.kind === "dir-rename").length;

console.log("━━━ Summary ━━━\n");
console.log(`  Files with content changes : ${contentCount}`);
console.log(`  File renames               : ${fileRenameCount}`);
console.log(`  Directory renames          : ${dirRenameCount}`);
console.log(`  omp.sh refs flagged (unchanged) : ${flaggedDomainHits.length}`);
console.log(
	`\n  Mode: ${DRY ? "DRY RUN (pass --apply to commit changes to disk)" : "APPLIED"}`,
);