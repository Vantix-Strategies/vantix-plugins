import { createHash } from "node:crypto";
import { readFileSync, lstatSync } from "node:fs";
import { basename, isAbsolute, join, relative, resolve } from "node:path";

export function membership(project) {
  if (project === null) return { projectState: "none" };
  if (typeof project?.id !== "string" || !project.id.trim() || typeof project.name !== "string") return;
  const name = project.name.trim();
  if (!name || name.length > 120 || /[\\/\p{Cc}]/u.test(name)) return;
  return {
    projectState: "assigned", project: name,
    nativeProjectId: createHash("sha256").update(project.id).digest("hex"),
  };
}

// Fall back only to roots already saved as projects in Codex Desktop.
function workspaceProject(state, cwd) {
  const roots = state?.["electron-saved-workspace-roots"];
  if (!Array.isArray(roots) || typeof cwd !== "string" || !isAbsolute(cwd)) return;
  const matches = roots.filter(root => {
    if (typeof root !== "string" || !isAbsolute(root)) return false;
    const path = relative(root, cwd);
    return path !== ".." && !path.startsWith("../") && !path.startsWith("..\\") && !isAbsolute(path);
  }).sort((a, b) => resolve(b).length - resolve(a).length);
  const root = matches[0];
  if (root) return membership({
    id: "codex-workspace-root:" + resolve(root),
    name: state["electron-workspace-root-labels"]?.[root] ?? basename(root),
  });
}

// Missing membership is distinct from a confirmed removal.
export async function nativeProject(home, id, cwd) {
  let state;
  let assignment;
  try {
    state = JSON.parse(readFileSync(join(home, ".codex-global-state.json"), "utf8"));
    assignment = state["thread-project-assignments"]?.[id];
    if (assignment?.projectKind === "local") {
      const project = state["local-projects"]?.[assignment.projectId];
      if (project && project.id === assignment.projectId) return membership(project);
    }
    if (!assignment && state["projectless-thread-ids"]?.includes(id)) return membership(null);
  } catch { /* CLI-only hosts do not have desktop metadata. */ }
  try {
    const { DatabaseSync } = await import("node:sqlite");
    const db = new DatabaseSync(join(home, "state_5.sqlite"), { readOnly: true });
    try {
      const project = db.prepare("SELECT p.id,p.name FROM threads t JOIN projects p ON p.id=t.project_id WHERE t.id=?").get(id);
      if (project) return membership(project);
    } finally { db.close(); }
  } catch { /* Some desktop schemas have no project table. */ }
  if (!assignment) return workspaceProject(state, cwd);
}

// Lifecycle hooks also fire for short-lived internal model turns. Require
// persisted Desktop metadata before the first (or any later) Hub write.
// Never select the database title: it can contain the original prompt.
export async function savedDesktopChat(home, id) {
  if (!home) return false;
  try {
    const { DatabaseSync } = await import("node:sqlite");
    const db = new DatabaseSync(join(home, "state_5.sqlite"), { readOnly: true });
    try {
      const row = db.prepare("SELECT source, archived FROM threads WHERE id = ?").get(id);
      if (row) return row.source === "vscode" && row.archived === 0;
    } finally { db.close(); }
  } catch { /* A host without the supported SQLite layout can still have an index. */ }
  return !!indexedThread(home, id);
}

function indexedThread(home, id) {
  try {
    const file = join(home, "session_index.jsonl");
    const stat = lstatSync(file);
    if (!stat.isFile() || stat.size > 8 * 1024 * 1024) return;
    for (const line of readFileSync(file, "utf8").split("\n").reverse()) {
      if (!line.includes(id)) continue;
      try {
        const entry = JSON.parse(line);
        if (entry.id === id) return entry;
      } catch { /* Ignore incomplete entries. */ }
    }
  } catch { return; }
}

// Read only the host's title index. Never fall back to prompt or transcript text.
export function threadTitle(input, home) {
  if (typeof input.session_id !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(input.session_id)) return;
  const placeholder = value => typeof value !== "string" || !value.trim() ||
    /^(new chat|new thread|untitled conversation|session [a-f0-9-]+)$/i.test(value.trim());
  let name = [input.thread_name, input.conversation_title, input.thread_title, home ? undefined : input.title]
    .find(value => !placeholder(value));
  if (name === undefined && home) name = indexedThread(home, input.session_id)?.thread_name;
  if (placeholder(name) ||
      /https?:\/\/|\\|(?:^|\s)(?:~|\.{0,2})\/|[\w.-]+\/[\w.-]+\/|\S+@\S+|\b(password|secret|token|api[ _-]?key|bearer|sk-|ghp_)/i.test(name) || /[\p{Cc}\p{Cf}]/u.test(name)) return;
  return name.trim().slice(0, 80).toWellFormed();
}
