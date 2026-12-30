import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { homedir } from "node:os";

// A short-lived local RPC context reuses Codex OAuth. No model turn or nested tracking.
export async function deliver(args) {
  const child = spawn("codex", ["app-server", "--disable", "hooks"], {
    cwd: homedir(), env: { ...process.env, VANTIX_PROJECT_BRIDGE: "1" },
    stdio: ["pipe", "pipe", "ignore"], windowsHide: true,
  });
  const lines = createInterface({ input: child.stdout });
  const pending = new Map();
  let serial = 0;
  const fail = () => {
    for (const { reject } of pending.values()) reject(new Error("Codex unavailable"));
    pending.clear();
  };
  child.on("error", fail);
  child.stdin.on("error", fail);
  child.on("exit", fail);
  lines.on("line", line => {
    let response;
    try { response = JSON.parse(line); } catch { return; }
    const entry = pending.get(response.id);
    if (!entry || response.method) return;
    pending.delete(response.id);
    if (response.error) entry.reject(new Error("RPC failed"));
    else entry.resolve(response.result);
  });
  const send = (method, params, id) => child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params, id }) + "\n");
  function call(method, params) {
    return new Promise((resolve, reject) => {
      pending.set(++serial, { resolve, reject });
      send(method, params, serial);
    });
  }
  const timer = setTimeout(() => { fail(); child.kill(); }, 10000);
  try {
    await call("initialize", { clientInfo: { name: "vantix_projects", version: "2.1.2" }, capabilities: { experimentalApi: true } });
    send("initialized", {});
    const { thread } = await call("thread/start", { ephemeral: true, sandbox: "read-only" });
    const result = await call("mcpServer/tool/call", {
      threadId: thread.id, server: "vantix", tool: "sync_session", arguments: args,
    });
    if (!result || result.isError) throw Error("Sync unavailable");
  } finally {
    clearTimeout(timer);
    lines.close();
    child.stdin.end();
    child.kill();
  }
}
