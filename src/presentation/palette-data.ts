import type { Command } from "../domain/command";
import { commands } from "../infra/registry";
import { files, type FileEntryLite } from "../infra/files";
import { openUrl } from "../infra/native";
import { closePalette } from "../config/window";

/// Unified palette entry — commands and file hits share one ranked list
/// (Raycast interleaves them; the `kind` picks the row rendering).
export interface Entry {
	label: string;
	sub: string;
	icon: string;
	kind: "command" | "file" | "web";
	key?: string;
	run: () => void | Promise<void>;
}

/// Per-session recency — last activated command ids float to the top.
const RECENT_CAP = 10;
const recent = new Map<string, number>();

function touchRecent(key: string) {
	recent.delete(key);
	recent.set(key, Date.now());
	while (recent.size > RECENT_CAP) {
		const oldest = recent.keys().next().value;
		if (oldest === undefined) break;
		recent.delete(oldest);
	}
}

function score(text: string, q: string): number {
	const t = text.toLowerCase();
	if (t.startsWith(q)) return 3;
	if (t.includes(q)) return 2;
	const words = q.split(/\s+/).filter(Boolean);
	return words.every((w) => t.includes(w)) ? 1 : 0;
}

const FILE_CAP = 12;
const RESULT_CAP = 24;

function fileEntries(q: string): Entry[] {
	if (!q) return [];
	const scored: { e: FileEntryLite; rank: number }[] = [];
	for (const f of files()) {
		const hay = `${f.name} ${f.path}`.toLowerCase();
		const rank = score(hay, q);
		if (rank > 0) scored.push({ e: f, rank });
		if (scored.length > 4000) break; // bounded scan — index can be 30k
	}
	scored.sort((a, b) => b.rank - a.rank);
	return scored.slice(0, FILE_CAP).map(({ e }) => ({
		label: e.name,
		sub: `file · ${e.path}`,
		icon: (e.name[0] ?? "?").toUpperCase(),
		kind: "file" as const,
		key: `f:${e.path}`,
		run: () => openUrl(`file://${e.path}`).then(() => undefined),
	}));
}

function commandEntries(q: string): Entry[] {
	const out: { e: Entry; rank: number }[] = [];
	for (const c of commands() as Command[]) {
		const hay = `${c.title} ${c.description ?? ""} ${(c.keywords ?? []).join(" ")}`;
		const rank = q ? score(hay, q) : 1;
		if (rank <= 0) continue;
		const boost = recent.has(`cmd:${c.id}`) ? 1.5 : 0;
		out.push({
			e: {
				label: c.title,
				sub: c.section ?? c.description ?? "",
				icon: c.icon ?? "›",
				kind: "command",
				key: `cmd:${c.id}`,
				run: c.action,
			},
			rank: rank + boost,
		});
	}
	out.sort((a, b) => b.rank - a.rank);
	return out.map((o) => o.e);
}

/// Ranked entries for the current query. Empty query shows all commands;
/// a non-empty query with zero hits appends a "Search the web" fallback.
export function entries(query: string): Entry[] {
	const q = query.trim().toLowerCase();
	const out = [...commandEntries(q), ...fileEntries(q)];
	// Re-rank the merged set: file hits carry their own rank inside
	// `fileEntries`, so cap them after commands by slicing groups — but
	// keep interleaving honest by sorting commands first then files.
	const seen = new Set<string>();
	const deduped: Entry[] = [];
	for (const e of out) {
		const k = `${e.label}|${e.sub}`;
		if (seen.has(k)) continue;
		seen.add(k);
		deduped.push(e);
		if (deduped.length >= RESULT_CAP) break;
	}
	if (q && deduped.length === 0) {
		deduped.push({
			label: `Search the web for "${query.trim()}"`,
			sub: "web",
			icon: "⌕",
			kind: "web",
			key: `web:${q}`,
			run: () =>
				openUrl(
					`https://duckduckgo.com/?q=${encodeURIComponent(query.trim())}`,
				).then(() => undefined),
		});
	}
	// Wrap runs to record recency before executing.
	for (const e of deduped) {
		const inner = e.run;
		const key = e.key;
		if (!key) continue;
		e.run = () => {
			closePalette();
			if (key.startsWith("cmd:")) touchRecent(key);
			return inner();
		};
	}
	return deduped;
}
