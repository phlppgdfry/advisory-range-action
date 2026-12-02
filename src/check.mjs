// Census lookup shared with the Advisory Range Check Forge app (no network).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
export const census = JSON.parse(readFileSync(join(here, "..", "data", "gaps.json"), "utf8"));

const ALIASES = { npm: "npm", pypi: "PyPI", pip: "PyPI", packagist: "Packagist", composer: "Packagist",
  "crates.io": "crates.io", cargo: "crates.io", rubygems: "RubyGems", nuget: "NuGet", go: "Go" };
export const resolveEcosystem = (e) => ALIASES[String(e || "").toLowerCase()];
const normVersion = (v) => String(v || "").trim().replace(/^v/i, "");
const normPackage = (eco, n) => (eco === "PyPI" ? String(n).toLowerCase().replace(/[-_.]+/g, "-") : String(n));

/** Census entries where this exact version is shown as unaffected while the machine range says affected. */
export function hitsFor(dep, entries = census.entries) {
  const eco = resolveEcosystem(dep.ecosystem);
  if (!eco) return [];
  const want = normPackage(eco, dep.package), v = normVersion(dep.version);
  return entries.filter((e) => e.ecosystem === eco && normPackage(eco, e.package) === want && e.gap.some((g) => normVersion(g) === v));
}
