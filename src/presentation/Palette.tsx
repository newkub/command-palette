import { keymap, Scroll, signal, Text, View } from "nsh";
import { Input } from "nsh/base";
import { C, clip } from "../shared/theme";
import { inputBase, Row } from "../shared/ui";
import { type Entry, entries } from "./palette-data";
import { ensureIndex, indexState } from "../infra/files";
import { closePalette } from "../config/window";

/// The palette window's whole body — the window itself is the floating
/// panel (`kind:"panel"`, `closeOnBlur`), so no modal layer is needed:
/// input on top, ranked results, footer hints. `mod+shift+k` toggles the
/// window globally; blur or Escape closes it.
const query = signal("");
const sel = signal(0);

function run(entry: Entry | undefined) {
	if (!entry) return;
	query.set("");
	sel.set(0);
	void entry.run();
}

function PaletteRow(props: { entry: () => Entry; index: () => number }) {
	const entry = props.entry;
	const active = () => sel() === props.index();
	return (
		<View
			onPress={() => run(entry())}
			style={{
				flexDirection: "row",
				alignItems: "center",
				gap: 10,
				paddingHorizontal: 12,
				paddingVertical: 8,
				borderRadius: 8,
				backgroundColor: active() ? C.elevated : "transparent",
			}}
			hoverStyle={{ backgroundColor: C.hover }}
		>
			<Text
				style={{
					width: 18,
					textAlign: "center",
					fontSize: 13,
					color: active() ? C.primary : C.muted,
				}}
			>
				{() => entry().icon}
			</Text>
			<Text
				style={{
					numberOfLines: 1,
					flex: 1,
					minWidth: 0,
					fontSize: 13,
					fontWeight: active() ? "600" : "400",
					color: C.fg,
				}}
			>
				{() => clip(entry().label, 60)}
			</Text>
			<Text
				style={{
					fontSize: 10,
					color: C.dim,
					numberOfLines: 1,
					maxWidth: 320,
				}}
			>
				{() => clip(entry().sub, 48)}
			</Text>
		</View>
	);
}

export function Palette() {
	// Kick the file walk on first mount — results stream in as it lands.
	void ensureIndex();
	const list = () => entries(query());
	const activeIndex = () => Math.min(sel(), Math.max(0, list().length - 1));
	const status = () =>
		indexState() === "indexing" ? "indexing files…" : "";
	return (
		<View
			style={{
				flex: 1,
				backgroundColor: C.bg,
				padding: 12,
			}}
		>
			<View
				style={{
					flex: 1,
					backgroundColor: C.panel,
					borderWidth: 1,
					borderColor: C.border,
					borderRadius: 14,
					overflow: "hidden",
				}}
			>
				<Row style={{ paddingHorizontal: 14, gap: 10 }}>
					<Text style={{ fontSize: 15, color: C.primary }}>◆</Text>
					<Input
						style={[
							inputBase,
							{ flex: 1, minWidth: 0, paddingHorizontal: 0 },
						]}
						value={query()}
						onChange={({ value }) => {
							query.set(value);
							sel.set(0);
						}}
						onKeyPress={(e) => {
							const count = list().length;
							if (e.key === "ArrowDown") {
								sel.set(Math.min(sel() + 1, Math.max(0, count - 1)));
							} else if (e.key === "ArrowUp") {
								sel.set(Math.max(sel() - 1, 0));
							} else if (e.key === "Escape") {
								closePalette();
							}
						}}
						onSubmit={() => run(list()[activeIndex()])}
						placeholder="Search commands and files…"
						accessibilityLabel="Command palette search"
						returnKeyType="go"
						autoFocus
					/>
				</Row>
				<View
					style={{
						height: 1,
						backgroundColor: C.border,
						marginHorizontal: 10,
					}}
				/>
				<Scroll style={{ flex: 1 }}>
					<View style={{ padding: 6, gap: 2 }}>
						<Each of={list()} key={(e: Entry) => `${e.label}|${e.sub}`}>
							{(entry: () => Entry, index: () => number) => (
								<PaletteRow entry={entry} index={index} />
							)}
						</Each>
						<If when={list().length === 0}>
							<Text
								style={{
									padding: 14,
									fontSize: 12,
									color: C.dim,
									textAlign: "center",
								}}
							>
								{status() || "No matches"}
							</Text>
						</If>
					</View>
				</Scroll>
				<Row
					style={{
						paddingHorizontal: 14,
						paddingVertical: 8,
						borderTopWidth: 1,
						borderTopColor: C.border,
						gap: 12,
					}}
				>
					<Text style={{ fontSize: 10, color: C.dim }}>
						{keymap.label("mod+shift+k")} toggle · ↑↓ select · ↵ open · esc
						close
					</Text>
				</Row>
			</View>
		</View>
	);
}
