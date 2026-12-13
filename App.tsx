import { mount } from "nsh";
import { Window } from "nsh/desktop";
import { seedCommands } from "./src/config/commands";
import { installHotkeys } from "./src/config/hotkeys";
import { Palette } from "./src/presentation/Palette";

mount(() => {
	seedCommands();
	installHotkeys();
	return (
		<Window
			id="palette"
			kind="panel"
			level="floating"
			closeOnBlur
			taskbar={false}
			resizable={false}
			defaultSize={{ width: 620, height: 460 }}
		>
			<Palette />
		</Window>
	);
});
