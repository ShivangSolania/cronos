import { $which, getProjectDir } from "@oh-my-pi/pi-utils";
import { $ } from "bun";
import type { SlashCommandRuntime } from "../types";
import { errorMessage } from "./parse";

const GRAPHIFY_INSTALL_HINT = [
	"graphify is not installed or not on PATH.",
	"",
	"Install it with:",
	"  uv tool install graphifyy        # recommended (Python 3.10+ required)",
	"  pipx install graphifyy           # alternative",
	"",
	"Then register the skill:",
	"  graphify install --project --platform agents",
	"",
	"See https://github.com/Graphify-Labs/graphify for details.",
].join("\n");

/**
 * Run the `graphify` CLI with the given arguments in the project directory.
 *
 * Returns `true` when graphify was found and spawned (regardless of exit code),
 * or `false` when graphify is not installed.
 */
export async function runGraphify(args: string, output: SlashCommandRuntime["output"], cwd?: string): Promise<boolean> {
	const graphifyPath = $which("graphify");
	if (!graphifyPath) {
		await output(GRAPHIFY_INSTALL_HINT);
		return false;
	}

	const projectDir = cwd ?? getProjectDir();

	// Split user args into an array for safe forwarding. Empty args default to
	// the current directory (".") as graphify's most common invocation.
	const argTokens = args.trim();
	const cmdArgs = argTokens ? argTokens.split(/\s+/) : ["."];

	try {
		const result = await $`${graphifyPath} ${cmdArgs}`.cwd(projectDir).quiet().nothrow();
		const stdout = result.text().trim();
		const stderr = result.stderr.toString().trim();
		const combined = [stdout, stderr].filter(Boolean).join("\n");

		if (result.exitCode !== 0) {
			await output(combined || `graphify exited with code ${result.exitCode}`);
		} else {
			await output(combined || "graphify completed successfully.");
		}
	} catch (err) {
		await output(`Failed to run graphify: ${errorMessage(err)}`);
	}

	return true;
}
