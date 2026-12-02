import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { hitsFor } from "../src/check.mjs";

test("census hit for codeigniter4/framework 4.7.2", () => {
  const h = hitsFor({ ecosystem: "Packagist", package: "codeigniter4/framework", version: "v4.7.2" });
  assert.equal(h[0].ghsa, "GHSA-2gr4-ppc7-7mhx");
});

test("action fails on the fixture and passes with fail-on=never", () => {
  const env = { ...process.env, INPUT_PATH: "test/fixtures" };
  assert.throws(() => execFileSync("node", ["src/index.mjs"], { env, stdio: "pipe" }));
  const out = execFileSync("node", ["src/index.mjs"], { env: { ...env, "INPUT_FAIL-ON": "never" } }).toString();
  assert.match(out, /2 pinned versions checked/);
  assert.match(out, /::error file=test\/fixtures\/composer.lock/);
});
