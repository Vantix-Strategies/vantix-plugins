import { readFileSync, writeFileSync, lstatSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const path = join(process.env.CODEX_HOME || join(homedir(), ".codex"), "AGENTS.md");
const fragment = readFileSync(new URL("./AGENTS.fragment.md", import.meta.url), "utf8");
const stat = lstatSync(path, { throwIfNoEntry: false });
if (stat && !stat.isFile()) throw Error("Review non-regular AGENTS.md manually");
const old = stat ? readFileSync(path, "utf8") : "";
const installed = old.includes(fragment);
if (!installed && old.includes("<!-- vantix-hub-sync:")) throw Error("Review edited exception manually");
switch (process.argv[2]) {
  case "install":
    if (!installed) writeFileSync(path, "\n" + fragment, { flag: "a", mode: 0o600 });
    break;
  case "remove":
    if (installed) writeFileSync(path, old.replace("\n" + fragment, ""));
    break;
  case "check":
    console.log(installed ? "Installed" : "Absent");
    break;
  default: throw Error("Expected check, install or remove");
}
