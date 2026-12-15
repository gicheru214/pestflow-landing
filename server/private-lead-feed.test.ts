import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { request } from "node:http";
import { gunzipSync } from "node:zlib";
import express from "express";
import { privateLeadFeed } from "./private-lead-feed";

const app = express();
let rows = [{ id: "lead", phone: "", consent: false, description: "example ".repeat(1000) }];
let loads = 0;
let fail = false;
app.get("/feed", privateLeadFeed({
  authorize: (req) => req.get("x-admin-password") === "test-secret",
  load: async () => { loads++; if (fail) throw new Error("database unavailable"); return rows; },
  errorMessage: "Failed to fetch audit leads",
}));
const server = app.listen(0, "127.0.0.1");
before(async () => { if (!server.listening) await new Promise<void>((resolve) => server.once("listening", resolve)); });
after(() => new Promise<void>((resolve) => server.close(() => resolve())));

function poll(headers: Record<string, string> = {}, method = "GET") {
  return new Promise<{ status: number; headers: import("node:http").IncomingHttpHeaders; body: Buffer }>((resolve, reject) => {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const req = request({ host: "127.0.0.1", port: address.port, path: "/feed", method,
      headers: { "x-admin-password": "test-secret", ...headers } }, (res) => {
      const parts: Buffer[] = [];
      res.on("data", (part) => parts.push(part));
      res.on("end", () => resolve({ status: res.statusCode!, headers: res.headers, body: Buffer.concat(parts) }));
    });
    req.on("error", reject);
    req.end();
  });
}

test("private feed preserves data, authentication and fresh updates while reducing transfer", async () => {
  const first = await poll({ "Accept-Encoding": "gzip" });
  assert.equal(first.status, 200);
  assert.equal(first.headers["content-encoding"], "gzip");
  assert.deepEqual(JSON.parse(gunzipSync(first.body).toString()), rows);
  assert.ok(first.body.length < JSON.stringify(rows).length / 5);
  assert.equal(first.headers["cache-control"], "no-store");
  const etag = String(first.headers.etag);
  const beforeLoads = loads;
  const same = await poll({ "If-None-Match": `"other", ${etag}`, "Cache-Control": "no-cache" });
  assert.equal(same.status, 304);
  assert.equal(same.body.length, 0);
  assert.equal(loads, beforeLoads + 1);

  const denied = await poll({ "x-admin-password": "wrong", "If-None-Match": etag });
  assert.equal(denied.status, 401);
  assert.equal(loads, beforeLoads + 1);

  // Updating an existing lead must invalidate the snapshot, including consent and phone changes.
  rows = [{ ...rows[0], phone: "+12025550147", consent: true }];
  const updated = await poll({ "If-None-Match": etag, "Accept-Encoding": "gzip;q=0, identity" });
  assert.equal(updated.status, 200);
  assert.notEqual(updated.headers.etag, etag);
  assert.equal(updated.headers["content-encoding"], undefined);
  assert.deepEqual(JSON.parse(updated.body.toString()), rows);
  const head = await poll({ "Accept-Encoding": "gzip" }, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(head.body.length, 0);

  fail = true;
  const failed = await poll({ "If-None-Match": String(updated.headers.etag) });
  assert.equal(failed.status, 500);
  assert.deepEqual(JSON.parse(failed.body.toString()), { error: "Failed to fetch audit leads" });
});
