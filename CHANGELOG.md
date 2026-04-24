# Changelog

All notable changes to `anima-eval` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — 2026-04-24

### Added
- Initial public surface: pure scoring functions + concurrency-bounded harness.
- `brier(prob, outcome)` — Brier score (strictly proper scoring rule).
- `logScore(prob, outcome)` — log score with `1e-9` numerical floor.
- `ece(forecasts, bins = 10)` — Expected Calibration Error with equal-width binning.
- `reliabilityDiagram(forecasts, bins = 10)` — per-bin reliability data for plotting.
- `aggregate(results)` — summary `{ n, brier, logScore, ece }`.
- `runHarness({ forecaster, corpus, concurrency = 4 })` — shared-index worker-pool runner that preserves input order, captures per-question errors without crashing the run, and computes the summary over successful rows only.

### Packaging
- Apache 2.0 license.
- Zero runtime dependencies.
- ESM module; `"type": "module"`.
- `engines.node >= 20`.
- `vitest ^3.0.0` as the only devDependency.
- 19 tests (14 scorer + 5 harness), all passing.

[0.1.0]: https://github.com/anima-eval/anima-eval/releases/tag/v0.1.0
