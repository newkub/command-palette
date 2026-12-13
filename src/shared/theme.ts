/// Chrome palette — dark-only for v1 (the panel is a transient launcher,
/// not a document surface). Same token names as the desktop `C` object so
/// ports stay mechanical.
export const C = {
	fg: "#e9ebf0",
	muted: "#9aa3b2",
	dim: "#5f6875",
	bg: "#0c0e13",
	sidebar: "#12151c",
	panel: "#1a1f29",
	elevated: "#242b37",
	hover: "#2c3442",
	border: "#2b333f",
	primary: "#ff7a45",
	onPrimary: "#221004",
	danger: "#ff6b6b",
	warning: "#f5b544",
	ok: "#4cc38a",
	info: "#5aa2ff",
} as const;

export function clip(text: string, max: number): string {
	return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
