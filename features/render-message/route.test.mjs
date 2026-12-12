import test from "node:test";
import assert from "node:assert/strict";
import { mockIntent } from "../../core/mocks/intents.ts";
import { mockProfileEnglish } from "../../core/mocks/profiles.ts";
import { POST } from "./route.ts";
import { validDeadline, distinct, sameNumbers } from "./checks.ts";

function send(body) {
  return POST(new Request("http://localhost/api/f/render-message", { method:"POST", body }));
}

for (const [reason, patch] of [
  ["impossible date", { deadline: "2026-02-31T12:00:00Z" }],
  ["missing offset", { deadline: "2026-10-25T02:30:00" }],
  ["ambiguous date", { deadline: "12/04/26" }],
  ["non-language original", { original: { ...mockIntent.original, language: 42 } }],
  ["ambiguous labels", { kind: "choice", options: [{ id: "x", label: "Mo" }, { id: "y", label: " mo " }] }],
  ["invalid options",{ kind:"choice",options:[] }],
  ["missing summary",{summary:" "}],
  ["malformed context",{context:[null]}],
  ["invalid emotion",{emotion:{label:"test",intensity:1.05}}],
]) {
  test("invalid input: " + reason, async () => {
    const response = await send(JSON.stringify({intent:{...mockIntent,...patch},profile:mockProfileEnglish}));
    assert.equal(response.status,400);
  });
}

test("bad JSON and oversized requests", async () => {
  assert.equal((await send("{")).status,400);
  assert.equal((await send("x".repeat(24001))).status,413);
});

test("date, number and selection validation",()=>{
  assert.ok(validDeadline("2028-02-29T04:30:00+01:00"));
  assert.ok(!validDeadline("2026-12-01T04:30:00+15:30"));
  assert.ok(!distinct(["Mo"," mo "]));
  assert.ok(sameNumbers("12,50","12.50"));
  assert.ok(!sameNumbers("12,50","50.12"));
  assert.ok(!sameNumbers("10:00","10:30"));
});
