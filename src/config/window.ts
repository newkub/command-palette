import { displays, Window } from "nsh/desktop";
import { Palette } from "../presentation/Palette";

/// The palette is a single floating panel window — Raycast-style: opens
/// centered near the top of the primary display, closes on blur, never
/// shows in the taskbar. `mod+shift+k` toggles it globally.
export const PALETTE_ID = "palette";

const W = 620;
const H = 460;

function anchor(): { x: number; y: number } | undefined {
	const primary = displays().find((d) => d.primary) ?? displays()[0];
	const b = primary?.visibleBounds;
	if (!b) return undefined;
	return {
		x: b.origin.x + Math.round((b.size.width - W) / 2),
		y: b.origin.y + Math.round(b.size.height * 0.18),
	};
}

export function paletteOpen(): boolean {
	return Boolean(Window.get(PALETTE_ID)?.state());
}

export function openPalette() {
	const existing = Window.get(PALETTE_ID);
	if (existing?.state()) {
		existing.focus();
		return;
	}
	Window.open(Palette, {
		id: PALETTE_ID,
		title: "Command Palette",
		kind: "panel",
		level: "floating",
		defaultSize: { width: W, height: H },
		defaultPosition: anchor(),
		resizable: false,
		closeOnBlur: true,
		taskbar: false,
	});
}

export function closePalette() {
	Window.get(PALETTE_ID)?.close();
}

export function togglePalette() {
	if (paletteOpen()) closePalette();
	else openPalette();
}
