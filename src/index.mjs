// GitHub Action entry point: find lockfiles, check every pinned version against the census, report and fail.
import { readdirSync, readFileSync, appendFileSync, statSync } from "node:fs";
import { join, relative, basename } from "node:path";
import { parseDependencies } from "./lockfile.mjs";
import { hitsFor, census } from "./check.mjs";

// GitHub keeps hyphens in input names (INPUT_FAIL-ON); also accept the underscore form for local runs.
const input = (name, def) => (process.env[`INPUT_${name.toUpperCase()}`] || process.env[`INPUT_${name.toUpperCase().replace(/-/g, "_")}`] || def).trim();
const root = input("path", ".");
const failOn = input("fail-on", "confirmed"); // confirmed | any | never
const SKIP = new Set(["node_modules", ".git", "vendor", "target", ".venv", "venv"]);
const KINDS = { "package-lock.json": "package-lock.json", "requirements.txt": "requirements.txt", "composer.lock": "composer.lock", "Cargo.lock": "Cargo.lock" };

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else if (KINDS[name]) yield p;
  }
}

const findings = [];
let checked = 0;
for (const file of walk(root)) {
  const { deps, error } = parseDependencies(KINDS[basename(file)], readFileSync(file, "utf8"));
  if (error) { console.log(`::warning file=${relative(".", file)}::${error}`); continue; }
  checked += deps.length;
  for (const d of deps) for (const h of hitsFor(d)) findings.push({ file: relative(".", file), ...d, ...h });
}

const order = { critical: 0, high: 1, moderate: 2, low: 3 };
findings.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));
for (const f of findings) {
  const level = f.confirmed ? "error" : "warning";
  const status = f.confirmed ? "confirmed in the code" : f.verdict === "machine_too_wide" ? "git says this release has the fix" : "not yet confirmed";
  console.log(`::${level} file=${f.file},title=${f.ghsa} (${f.severity})::${f.package}@${f.version} is shown as unaffected on ${f.url} ("${f.displayed}") but is inside the vulnerable range ${f.machine}; first patched ${f.patched}. Census: ${status}.`);
}

const summary = [
  "## Advisory Range Check",
  "",
  `${checked} pinned versions checked against ${census.entries.length} census records (${census.source}).`,
  "",
  findings.length
    ? ["| Package | Version | Advisory | Severity | Page says | Fixed in | Census |", "|---|---|---|---|---|---|---|",
       ...findings.map((f) => `| ${f.package} | ${f.version} | [${f.ghsa}](${f.url}) | ${f.severity} | ${f.displayed} | ${f.patched} | ${f.confirmed ? "confirmed" : f.verdict} |`)].join("\n")
    : "No pinned version is in a range that an advisory page shows as safe by mistake.",
  "",
  "Method: https://doi.org/10.5281/zenodo.24747190",
].join("\n");
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `findings=${findings.length}\nchecked=${checked}\n`);
console.log(summary);

const failing = failOn === "never" ? [] : failOn === "any" ? findings : findings.filter((f) => f.confirmed);
if (failing.length) { console.log(`::error::${failing.length} dependency version(s) are shown as safe on an advisory page while still vulnerable.`); process.exit(1); }
