import { signal } from "nsh";
import type { Command } from "../domain/command";

/// Command registry — `commands` is a signal so built-ins registering at
/// boot and user snippets added later both re-render the result list.
export const commands = signal<Command[]>([]);

export function register(cmd: Command) {
	commands.update((list) => {
		if (list.some((c) => c.id === cmd.id)) return list;
		return [...list, cmd];
	});
}

export function registerAll(list: Command[]) {
	for (const c of list) register(c);
}
