import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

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

// No filesystem inference. Missing membership is distinct from a confirmed removal.
export async function nativeProject(home, id) {
  try {
    const state = JSON.parse(readFileSync(join(home, ".codex-global-state.json"), "utf8"));
    const assignment = state["thread-project-assignments"]?.[id];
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
      return membership(project);
    } finally { db.close(); }
  } catch { return undefined; }
}

export function context(id) {
  return "Automatic Vantix session. Keep the identifier private. For authorized milestones use sync_session with " +
    JSON.stringify({ sessionId: id, platform: "Codex", event: "milestone" }) +
    ". Never infer project names or call start_session. Only use predefined activity categories and truthful status.";
}
