mod routes;

use nsh_core::prelude::*;

/// The `palette-native` native module: every TSX `PaletteNative.request`
/// call lands on `request`, which dispatches the route and answers with
/// a JSON document.
#[module]
pub struct PaletteNative;

#[module]
impl PaletteNative {
	/// Route dispatch entry — `route` names the verb, `body` is its JSON
	/// arguments; the result is a JSON string the TSX side parses.
	pub async fn request(route: String, body: String) -> Result<String, String> {
		blocking(move || routes::dispatch(&route, &body))
			.await
			.map_err(|e| e.to_string())?
	}
}

#[native_module("palette-native")]
fn native(registry: &mut Registry) {
	registry.module::<PaletteNative>();
}
