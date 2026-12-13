import { PaletteNative } from "palette-native";

/// Thin TSX bridge to the `palette-native` nshm crate — every route
/// returns a JSON document the caller narrows itself (there is no shared
/// snapshot signal like the desktop bridge; the palette is stateless
/// between calls).
export const native = {
	request<T = unknown>(route: string, body: Record<string, unknown> = {}): Promise<T> {
		return PaletteNative.request(route, JSON.stringify(body)).then(
			(raw) => JSON.parse(raw) as T,
		);
	},
};

export interface SpawnResult {
	pid: number;
}

export interface FileIndexResult {
	files: { path: string }[];
	truncated: boolean;
}

export const openUrl = (url: string) =>
	native.request("open.url", { url });

export const spawn = (cmd: string, args: string[] = []) =>
	native.request<SpawnResult>("proc.spawn", { cmd, args });

export const fileIndex = (root: string, limit = 30_000) =>
	native.request<FileIndexResult>("file.index", { root, limit });

export interface SysInfo {
	home: string;
}

export const sysInfo = () => native.request<SysInfo>("sys.info");
