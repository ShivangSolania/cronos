import { describe, expect, it } from "bun:test";
import { InternalUrlRouter } from "@cronos/pi-coding-agent/internal-urls";

describe("CronosProtocolHandler", () => {
	it("treats cronos://docs as the documentation root", async () => {
		const resource = await InternalUrlRouter.instance().resolve("cronos://docs");

		expect(resource.content).toContain("# Documentation");
		expect(resource.content).toContain("tools/read.md");
	});

	it("resolves docs-prefixed documentation paths", async () => {
		const router = InternalUrlRouter.instance();
		const direct = await router.resolve("cronos://tools/read.md");
		const prefixed = await router.resolve("cronos://docs/tools/read.md");

		expect(prefixed.content).toBe(direct.content);
		expect(prefixed.content).toContain("# read");
	});
});
