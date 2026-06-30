import { type Component, matchesKey, truncateToWidth, visibleWidth } from "@oh-my-pi/pi-tui";
import type { NumstatEntry } from "../../commit/types";
import type { KeybindingsManager } from "../../config/keybindings";
import { shortenPath } from "../../tools/render-utils";
import { type ThemeColor, theme } from "../theme/theme";
import type { SidePanelRecentAction, TodoPhase, TodoStatus } from "../types";
import { bottomBorder, row, topBorder } from "./overlay-box";

const CONTENT_WIDTH = 26;
export const SIDE_PANEL_WIDTH = CONTENT_WIDTH + 4;
const QUICK_COMMANDS = ["/plan", "/review", "/fix", "/test", "/verify", "/commit", "/release", "/explain", "/memory"];

export interface SidePanelSnapshot {
	repo: string;
	file?: string;
	branch?: string;
	contextPath?: string;
	todoPhases: readonly TodoPhase[];
	changes: readonly NumstatEntry[];
	recentActions: readonly SidePanelRecentAction[];
	approvalActive: boolean;
	memoryUpdated?: string;
	contextUsedTokens: number;
	contextWindow: number;
}

export interface SidePanelOverlayOptions {
	getSnapshot: () => SidePanelSnapshot;
	keybindings: Pick<KeybindingsManager, "matches">;
	onClose: () => void;
}

export class SidePanelOverlay implements Component {
	#getSnapshot: () => SidePanelSnapshot;
	#keybindings: Pick<KeybindingsManager, "matches">;
	#onClose: () => void;

	constructor(options: SidePanelOverlayOptions) {
		this.#getSnapshot = options.getSnapshot;
		this.#keybindings = options.keybindings;
		this.#onClose = options.onClose;
	}

	handleInput(data: string): void {
		if (matchesKey(data, "escape") || this.#keybindings.matches(data, "app.sidePanel.toggle")) {
			this.#onClose();
		}
	}

	render(_width: number): readonly string[] {
		const snapshot = this.#getSnapshot();
		const lines = [topBorder(SIDE_PANEL_WIDTH, "")];
		this.#section(lines, "WORKSPACE");
		this.#kv(lines, "repo", snapshot.repo);
		this.#kv(lines, "file", snapshot.file ?? "-");
		this.#kv(lines, "branch", snapshot.branch ?? "-");
		if (snapshot.contextPath) this.#kv(lines, "ctx", snapshot.contextPath);
		this.#blank(lines);
		this.#section(lines, "QUICK COMMANDS");
		for (let i = 0; i < QUICK_COMMANDS.length; i += 3) {
			this.#line(
				lines,
				QUICK_COMMANDS.slice(i, i + 3)
					.map(command => command.padEnd(8))
					.join("")
					.trimEnd(),
			);
		}
		this.#blank(lines);
		this.#section(lines, "PLAN");
		const tasks = snapshot.todoPhases.flatMap(phase => phase.tasks);
		for (const task of tasks.slice(0, 5))
			this.#line(lines, `${statusGlyph(task.status)} ${task.content}`, statusColor(task.status));
		if (tasks.length === 0) this.#line(lines, "○ No active plan", "muted");
		this.#blank(lines);
		this.#section(lines, "CHANGES");
		for (const change of snapshot.changes.slice(0, 4)) this.#change(lines, change);
		if (snapshot.changes.length === 0) this.#line(lines, "No changes", "muted");
		this.#blank(lines);
		this.#section(lines, "RECENT");
		for (const action of snapshot.recentActions.slice(-3)) {
			this.#line(lines, `${actionGlyph(action.status)} ${action.label}`, actionColor(action.status));
		}
		if (snapshot.recentActions.length === 0) this.#line(lines, "○ No actions", "muted");
		this.#blank(lines);
		this.#section(lines, "SESSION");
		this.#kv(lines, "Approval", snapshot.approvalActive ? "active" : "inactive");
		this.#kv(lines, "Memory", snapshot.memoryUpdated ?? "-");
		this.#kv(lines, "Context", formatContext(snapshot.contextUsedTokens, snapshot.contextWindow));
		lines.push(bottomBorder(SIDE_PANEL_WIDTH));
		return lines;
	}

	#section(lines: string[], label: string): void {
		this.#line(lines, label, "muted", true);
	}

	#blank(lines: string[]): void {
		this.#line(lines, "");
	}

	#kv(lines: string[], label: string, value: string): void {
		const line = theme.fg("dim", label.padEnd(8)) + theme.fg("muted", value);
		lines.push(row(fitContent(line), SIDE_PANEL_WIDTH));
	}

	#change(lines: string[], change: NumstatEntry): void {
		const file = theme.fg("muted", truncatePlain(shortenPath(change.path), 14).padEnd(14));
		const additions = change.additions > 0 ? theme.fg("success", `+${change.additions}`) : "";
		const deletions = change.deletions > 0 ? theme.fg("error", ` -${change.deletions}`) : "";
		lines.push(row(fitContent(file + additions + deletions), SIDE_PANEL_WIDTH));
	}

	#line(lines: string[], text: string, color: ThemeColor = "muted", bold = false): void {
		const content = theme.fg(color, truncatePlain(text, CONTENT_WIDTH));
		lines.push(row(bold ? theme.bold(content) : content, SIDE_PANEL_WIDTH));
	}
}

function fitContent(text: string): string {
	const width = visibleWidth(text);
	if (width === CONTENT_WIDTH) return text;
	if (width < CONTENT_WIDTH) return text + " ".repeat(CONTENT_WIDTH - width);
	return truncateToWidth(text, CONTENT_WIDTH);
}

function truncatePlain(text: string, width: number): string {
	if (visibleWidth(text) <= width) return text;
	return `${truncateToWidth(text, Math.max(0, width - 1))}…`;
}

function statusGlyph(status: TodoStatus): string {
	if (status === "completed") return "✓";
	if (status === "in_progress") return "✶";
	return "○";
}

function statusColor(status: TodoStatus): ThemeColor {
	if (status === "completed") return "success";
	if (status === "in_progress") return "accent";
	return "muted";
}

function actionGlyph(status: SidePanelRecentAction["status"]): string {
	if (status === "running") return "✶";
	if (status === "error") return "×";
	return "✓";
}

function actionColor(status: SidePanelRecentAction["status"]): ThemeColor {
	if (status === "running") return "accent";
	if (status === "error") return "error";
	return "success";
}

function formatContext(usedTokens: number, contextWindow: number): string {
	if (contextWindow <= 0) return "-";
	return `${formatK(usedTokens)}/${formatK(contextWindow)}`;
}

function formatK(tokens: number): string {
	return `${Math.round(tokens / 1000)}K`;
}
