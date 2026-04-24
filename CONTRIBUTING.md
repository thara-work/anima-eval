# Contributing to anima-eval

Thanks for taking the time to contribute. This package is intentionally small — pure scoring functions and a concurrency-bounded harness. Contributions that keep it that way are the easiest to land.

## Ground rules

1. **Zero runtime dependencies.** `dependencies` in `package.json` must stay empty. Dev tooling (test runners, linters) is fine.
2. **Zero imports from parent repo.** `src/` must not reference `../src/` or anything outside `anima-eval/`. This keeps the package publishable on its own.
3. **Pure functions.** Scoring primitives (`brier`, `logScore`, `ece`, `reliabilityDiagram`, `aggregate`) must be deterministic, side-effect-free, and safe to call from any environment.
4. **Node 20+ only.** We target the current LTS. No transpile step, no CJS output.

## Development

```bash
git clone <repo>
cd anima-eval
npm install
npm test
```

## Pull request checklist

- [ ] Tests added or updated. Pure-function changes → `tests/scorer.test.js`. Harness changes → `tests/harness.test.js`.
- [ ] `npm test` green locally.
- [ ] No new runtime dependencies (or a clear rationale in the PR body if truly required).
- [ ] Public API changes documented in `README.md`.
- [ ] Changelog entry in `CHANGELOG.md` under the unreleased section (if it exists).

## Style

- ES modules (`import` / `export`). No CommonJS.
- Named exports only — no default exports.
- `const` by default. Avoid mutable module state.
- Keep files under 200 lines.

## Reporting issues

Open an issue with:
- minimal repro (inputs + expected vs actual)
- Node version (`node -v`)
- anima-eval version

## License

By contributing, you agree that your contributions are licensed under Apache-2.0.
