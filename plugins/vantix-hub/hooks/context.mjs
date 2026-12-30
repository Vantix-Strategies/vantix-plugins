import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { payload } from "./event.mjs";
import { deliver } from "./bridge.mjs";

async function main() {
  if (process.env.VANTIX_PROJECT_BRIDGE) return;
  const home = process.env.CODEX_HOME || join(homedir(), ".codex");
  let settings = {};
  try {
    settings = JSON.parse(readFileSync(join(home, "vantix-tracking.json"), "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") return;
  }
  const enabled = (key, fallback) => process.env[key] === undefined
    ? fallback === true : process.env[key] === "1";
  if (!enabled("VANTIX_TRACKING_ENABLED", settings?.enabled)) return;
  const args = await payload("Codex", JSON.parse(readFileSync(0, "utf8")), {
    enabled: true,
    originator: process.env.CODEX_INTERNAL_ORIGINATOR_OVERRIDE,
    shareTitles: enabled("VANTIX_SHARE_TITLES", settings?.shareTitles),
    home,
  });
  if (args) await deliver(args);
}
main().catch(() => console.error("Vantix sync unavailable."));
