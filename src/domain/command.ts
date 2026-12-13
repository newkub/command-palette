/// Command contract — ported from `packages/shared` `domain/types/command.ts`
/// so palette entries stay shape-compatible with the web palette even though
/// the runtime (QuickJS signals vs SolidJS) is different.
export interface Command {
	/// Stable id — used for recent-ranking keys (`cmd:<id>`).
	id: string;
	title: string;
	description?: string;
	/// Glyph or short text shown in the row's icon slot.
	icon?: string;
	keywords?: string[];
	/// Group heading — commands sharing a section cluster together.
	section?: string;
	action: () => void | Promise<void>;
}

/// A file-index hit shown alongside commands (Raycast "Search Files").
export interface FileEntry {
	path: string;
	name: string;
}
