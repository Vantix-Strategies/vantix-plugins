import test from "node:test";
import assert from "node:assert/strict";
import { check } from "../setup/check-auth.mjs";

const server = { name: "vantix", enabled: true, transport: { url: "https://app.vantixstrategies.com/api/mcp" }, auth_status: "o_auth" };
const probe = servers => check(args => {
  assert.deepEqual(args, ["mcp", "list", "--json"]);
  return JSON.stringify(servers);
});

test("check supports CLI OAuth spellings and ignores unrelated servers", () => {
  assert.equal(probe([{ name: "other" }, server]), null);
  assert.equal(probe([{ ...server, auth_status: "oauth" }]), null);
});
test("native OAuth works without desktop storage flags and rejects ambiguous servers", () => {
  assert.equal(probe([server]), null);
  assert.match(probe([server, server]), /duplicate/);
});
test("missing plugin, unexpected endpoint and missing credentials fail closed", () => {
  assert.ok(probe([]));
  for (const override of [{ enabled: false }, { transport: { url: "https://example.org" } }, { auth_status: "not_logged_in" }])
    assert.ok(probe([{ ...server, ...override }]));
});
