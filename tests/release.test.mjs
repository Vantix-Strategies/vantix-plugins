import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkDiscovery } from "../setup/check-discovery.mjs";

const origin = "https://app.vantixstrategies.com";
const trackingScopes = ["agents:read", "projects:read", "updates:read", "sessions:write", "sessions:heartbeat"];
const scopes = [...trackingScopes, "pages:read", "pages:write"];
const read = path => JSON.parse(readFileSync(path, "utf8"));

test("the Vantix Strategies marketplace requests the tracking and Pages scopes", () => {
  const market = read(".agents/plugins/marketplace.json");
  assert.equal(market.name, "vantix-strategies");
  const entry = market.plugins.find(p => p.name === "vantix-hub");
  const root = entry.source.path;
  const plugin = read(root + "/.codex-plugin/plugin.json");
  assert.equal(plugin.name, entry.name);
  assert.equal(plugin.version, "2.2.1");
  assert.deepEqual(read(root + "/" + plugin.mcpServers), {
    mcpServers: { vantix: { url: origin + "/api/mcp", scopes } },
  });
  assert.match(readFileSync(root + "/hooks/bridge.mjs", "utf8"), /version: "2\.2\.1"/);
  assert.match(readFileSync(root + "/" + plugin.skills + "/hub-status/SKILL.md", "utf8"), /list_projects/);
});

test("discovery checks both public documents without sending credentials or following redirects", async () => {
  const auth = {
    issuer: origin, authorization_endpoint: origin + "/oauth/authorize", registration_endpoint: origin + "/oauth/register",
    token_endpoint: origin + "/oauth/token", authorization_response_iss_parameter_supported: true,
    code_challenge_methods_supported: ["S256"], token_endpoint_auth_methods_supported: ["none"], scopes_supported: scopes,
  };
  const resource = { resource: origin + "/api/mcp", authorization_servers: [origin], scopes_supported: scopes };
  const check = (server = auth, target = resource, permissions) => checkDiscovery(async (url, options) => {
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers, undefined);
    assert.equal(options.method ?? "GET", "GET");
    if (url === origin + "/.well-known/oauth-authorization-server") return Response.json(server);
    assert.equal(url, origin + "/.well-known/oauth-protected-resource/api/mcp");
    return Response.json(target);
  }, permissions);
  await check();
  const trackingAuth = { ...auth, scopes_supported: trackingScopes };
  const trackingResource = { ...resource, scopes_supported: trackingScopes };
  await check(trackingAuth, trackingResource, trackingScopes);
  await assert.rejects(check(trackingAuth, trackingResource), /Missing/);
  await assert.rejects(check({ ...auth, issuer: "https://example.org" }), /Incompatible/);
  await assert.rejects(check({ ...auth, code_challenge_methods_supported: ["plain"] }), /Incompatible/);
  await assert.rejects(check({ ...auth, scopes_supported: scopes.slice(1) }), /Missing/);
  await assert.rejects(check(auth, { ...resource, scopes_supported: [] }), /Missing/);
  await assert.rejects(checkDiscovery(async () => new Response(null, { status: 503 })), /Discovery failed/);
});
