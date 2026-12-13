import { keymap } from "nsh";
import { GlobalShortcut } from "nsh/desktop";
import { togglePalette } from "./window";

/// Global hotkey — works even when another app has the keyboard.
/// `mod+k` inside the palette window toggles it closed (parity with the
/// desktop palette's in-app bind); `escape` is handled by the input.
export function installHotkeys() {
	void GlobalShortcut.register("mod+shift+k", togglePalette);
	keymap.bind("mod+k", togglePalette);
}
