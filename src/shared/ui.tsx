import { View } from "nsh";
import { C } from "./theme";

/// Input chrome — static object (no theme signal in this app).
export const inputBase = {
	height: 46,
	paddingHorizontal: 14,
	fontSize: 14,
	color: C.fg,
	backgroundColor: "transparent",
	borderWidth: 0,
	borderRadius: 0,
};

export function Row(props: {
	children: any;
	gap?: number;
	style?: any;
}) {
	return (
		<View
			style={[
				{
					flexDirection: "row",
					alignItems: "center",
					gap: props.gap ?? 8,
				},
				props.style,
			]}
		>
			{props.children}
		</View>
	);
}
