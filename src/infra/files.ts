import { Storage, signal } from "nsh";
import { fileIndex, type FileIndexResult, sysInfo } from "./native";

/// File index — lazily walks the configured roots once per session and
/// caches the path list; the fuzzy matcher in `palette-data` filters it
/// per keystroke. Roots come from `Storage` (`palette.roots`, `;`/`,`
/// separated) so the user can extend the indexed dirs without a rebuild;
/// the home dir is always included and resolved natively.
export const files = signal<FileEntryLite[]>([]);
export const indexState = signal<"idle" | "indexing" | "ready" | "error">("idle");

export interface FileEntryLite {
	path: string;
	name: string;
}

const INDEX_CAP = 30_000;

async function roots(): Promise<string[]> {
	const extra = ((await Storage.getItem("palette.roots")) ?? "")
		.split(/[;,]/)
		.map((s) => s.trim())
		.filter(Boolean);
	const stored = await Storage.getItem("palette.home");
	const home = stored ?? (await sysInfo().then((i) => i.home).catch(() => ""));
	return [home, ...extra].filter(Boolean);
}

let started = false;

/// Drop the cache and re-walk — the "Rebuild file index" command calls
/// this after the user edits `palette.roots`.
export function rebuildIndex(): Promise<void> {
	started = false;
	files.set([]);
	indexState.set("idle");
	return ensureIndex();
}

/// Kick the walk once; concurrent callers share the in-flight promise.
export function ensureIndex(): Promise<void> {
	if (started) return Promise.resolve();
	started = true;
	indexState.set("indexing");
	return roots()
		.then((rs) =>
			Promise.all(
				rs.map((root) =>
					fileIndex(root, INDEX_CAP).catch(
						(): FileIndexResult => ({ files: [], truncated: false }),
					),
				),
			),
		)
		.then((results) => {
			const seen = new Set<string>();
			const out: FileEntryLite[] = [];
			for (const r of results) {
				for (const f of r.files) {
					const p = f.path.replace(/\\/g, "/");
					if (seen.has(p)) continue;
					seen.add(p);
					out.push({ path: p, name: p.split("/").pop() ?? p });
					if (out.length >= INDEX_CAP) break;
				}
				if (out.length >= INDEX_CAP) break;
			}
			files.set(out);
			indexState.set("ready");
		})
		.catch(() => indexState.set("error"));
}
