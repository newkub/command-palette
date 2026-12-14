use serde_json::{json, Value};
use std::path::Path;
use std::process::{Command, Stdio};

/// Route table — `route` names the verb, `body` is its JSON arguments.
/// Every handler returns a JSON value serialized to a string.
pub fn dispatch(route: &str, body: &str) -> Result<String, String> {
	let args: Value = serde_json::from_str(body).unwrap_or_else(|_| json!({}));
	let out = match route {
		"sys.info" => sys_info(),
		"proc.spawn" => proc_spawn(&args),
		"open.url" => open_url(&args),
		"file.index" => file_index(&args),
		other => return Err(format!("unknown route: {other}")),
	}?;
	serde_json::to_string(&out).map_err(|e| e.to_string())
}

fn sys_info() -> Result<Value, String> {
	let home = std::env::var("USERPROFILE")
		.or_else(|_| std::env::var("HOME"))
		.map_err(|_| "no home directory".to_string())?;
	Ok(json!({ "home": home }))
}

/// Detached spawn — the palette launches CLIs/URLs without a terminal;
/// TUIs that need a console should be started through the user's shell.
fn proc_spawn(args: &Value) -> Result<Value, String> {
	let cmd = args["cmd"].as_str().ok_or("missing cmd")?;
	let argv: Vec<String> = args["args"]
		.as_array()
		.map(|a| a.iter().filter_map(|v| v.as_str().map(String::from)).collect())
		.unwrap_or_default();
	let child = Command::new(cmd)
		.args(&argv)
		.stdin(Stdio::null())
		.stdout(Stdio::null())
		.stderr(Stdio::null())
		.spawn()
		.map_err(|e| format!("spawn {cmd}: {e}"))?;
	Ok(json!({ "pid": child.id() }))
}

/// OS "open" — the same verb browsers use for `https:` and `file://`.
fn open_url(args: &Value) -> Result<Value, String> {
	let url = args["url"].as_str().ok_or("missing url")?;
	let mut c = if cfg!(windows) {
		let mut c = Command::new("cmd");
		c.arg("/C").arg("start").arg("").arg(url);
		c
	} else if cfg!(target_os = "macos") {
		let mut c = Command::new("open");
		c.arg(url);
		c
	} else {
		let mut c = Command::new("xdg-open");
		c.arg(url);
		c
	};
	c.stdin(Stdio::null())
		.stdout(Stdio::null())
		.stderr(Stdio::null())
		.spawn()
		.map_err(|e| format!("open {url}: {e}"))?;
	Ok(json!({ "ok": true }))
}

/// Bounded file walk — `ignore`'s WalkBuilder respects .gitignore and
/// skips hidden dirs; `limit` caps results and sets `truncated`.
fn file_index(args: &Value) -> Result<Value, String> {
	let root = args["root"].as_str().unwrap_or("");
	let root = if root.is_empty() {
		std::env::var("USERPROFILE")
			.or_else(|_| std::env::var("HOME"))
			.map_err(|e| format!("env: {e}"))?
	} else {
		root.to_string()
	};
	let limit = args["limit"].as_u64().unwrap_or(30_000) as usize;
	let mut files = Vec::new();
	let mut truncated = false;
	for entry in ignore::WalkBuilder::new(Path::new(&root))
		.hidden(true)
		.git_ignore(true)
		.git_global(true)
		.git_exclude(true)
		.max_depth(Some(12))
		.build()
		.flatten()
	{
		if !entry.file_type().map(|t| t.is_file()).unwrap_or(false) {
			continue;
		}
		if files.len() >= limit {
			truncated = true;
			break;
		}
		files.push(json!({ "path": entry.path().to_string_lossy() }));
	}
	Ok(json!({ "files": files, "truncated": truncated }))
}
