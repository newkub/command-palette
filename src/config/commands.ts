import { Application } from "nsh/desktop";
import { openUrl, spawn, sysInfo } from "../infra/native";
import { rebuildIndex } from "../infra/files";
import { registerAll } from "../infra/registry";
import type { Command } from "../domain/command";

/// Built-in commands — registered once at boot. File hits and the
/// web-search fallback are synthesized in `palette-data`, not here.
export function seedCommands() {
	const cmds: Command[] = [
		{
			id: "open-home",
			title: "Open Home Folder",
			description: "reveal the indexed home directory",
			icon: "⌂",
			section: "System",
			keywords: ["home", "folder", "files"],
			action: async () => {
				const { home } = await sysInfo();
				if (home) await openUrl(`file://${home.replace(/\\/g, "/")}`);
			},
		},
		{
			id: "rebuild-index",
			title: "Rebuild File Index",
			description: "re-walk the palette roots",
			icon: "⟳",
			section: "System",
			keywords: ["index", "files", "refresh", "reindex"],
			action: () => rebuildIndex().then(() => undefined),
		},
		{
			id: "quit",
			title: "Quit Command Palette",
			description: "exit the app",
			icon: "⏻",
			section: "System",
			keywords: ["quit", "exit", "close"],
			action: () => Application.quit(),
		},
		// The Rust CLIs moved into `apps/` as submodules — when installed
		// (`cargo install --path`) they land on PATH and spawn detached.
		...(["git", "notes", "github", "agents", "tasks"] as const).map(
			(name): Command => ({
				id: `run-${name}`,
				title: `Run ${name}`,
				description: `${name} CLI`,
				icon: "›",
				section: "Tools",
				keywords: [name, "cli", "run"],
				action: () => spawn(name).then(() => undefined),
			}),
		),
	];
	registerAll(cmds);
}
