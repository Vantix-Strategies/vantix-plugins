import test from "node:test";
import assert from "node:assert/strict";
import { check } from "../setup/check-auth.mjs";

const server = { name: "vantix", enabled: true, transport: { url: "https://app.vantixstrategies.com/api/mcp" }, auth_status: "o_auth" };
const probe = servers => check(([cmd]) => cmd === "features" ? "secret_auth_storage stable true" : JSON.stringify(servers));

test("check supports CLI OAuth spellings and ignores unrelated servers", () => {
  assert.equal(probe([{ name: "other" }, server]), null);
  assert.equal(probe([{ ...server, auth_status: "oauth" }]), null);
});
test("unsupported or disabled storage stops before MCP discovery", () => {
  for (const line of ["", "secret_auth_storage stable false"])
    assert.ok(check(([cmd]) => { assert.equal(cmd, "features"); return line; }));
});
test("missing plugin, unexpected endpoint and missing credentials fail closed", () => {
  assert.ok(probe([]));
  for (const override of [{ enabled: false }, { transport: { url: "https://example.org" } }, { auth_status: "not_logged_in" }])
    assert.ok(probe([{ ...server, ...override }]));
});
