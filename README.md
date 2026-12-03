# Advisory Range Check (GitHub Action)

[![GitHub Marketplace](https://img.shields.io/badge/Marketplace-Advisory%20Range%20Check-blue?logo=github)](https://github.com/marketplace/actions/advisory-range-check) [![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24747190.svg)](https://doi.org/10.5281/zenodo.24747190)

Fails your build when a pinned dependency is **shown as safe on a GitHub security advisory page while it is still
vulnerable**.

A reviewed GitHub advisory stores its affected versions twice: the machine range that Dependabot reads, and the
"Affected versions" text people read on the page. A census of the whole GitHub Advisory Database found 278 records
where the two disagree on real releases, 59 of them confirmed in the code
([paper](https://doi.org/10.5281/zenodo.24747190) ·
[data](https://www.kaggle.com/datasets/phlppgdfry/ghsa-displayed-vs-machine-version-ranges)).
If you triage by reading the advisory page, those releases look fine. This action catches them.

## Usage

```yaml
- uses: actions/checkout@v4
- uses: phlppgdfry/advisory-range-action@v1
  with:
    fail-on: confirmed   # confirmed (default) | any | never
```

It searches the repository for `package-lock.json`, `requirements.txt` (pinned `==` lines), `composer.lock` and
`Cargo.lock`, checks every pinned version, writes a table to the job summary and annotates the lockfile.
No network calls and no token needed: the census data ships with the action.

| Input | Default | Meaning |
|---|---|---|
| `path` | `.` | Directory to search |
| `fail-on` | `confirmed` | `confirmed`: fail on findings confirmed in the code; `any`: fail on every finding; `never`: report only |

Outputs: `findings`, `checked`.

## What it does not do

It is not a replacement for Dependabot or `npm audit`: it only knows the census records, where the advisory page and the
machine data disagree. Always upgrade to the first patched version the advisory names.

Same engine as the [Advisory Range Check](https://github.com/phlppgdfry/advisory-range-check) Jira/Rovo app.
Licence: MIT. Data: derived from the GitHub Advisory Database (CC BY 4.0).
