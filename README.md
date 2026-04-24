# anima-eval

Open-source calibration harness for probabilistic forecasters. Pure, zero-dependency scoring functions plus a concurrency-bounded runner for evaluating a forecaster against a resolved corpus.

- **License:** Apache-2.0
- **Status:** `0.1.0` — first public release. See [CHANGELOG](./CHANGELOG.md).
- **Node:** `>=20`
- **Repo:** [github.com/thara-work/anima-eval](https://github.com/thara-work/anima-eval)

## Install

```bash
npm install anima-eval
```

## Quickstart

```js
import { runHarness, brier, logScore, ece, aggregate } from 'anima-eval';

const corpus = [
  { id: 'q1', text: 'Will X happen by 2026-12-31?', resolution: 1 },
  { id: 'q2', text: 'Will Y happen by 2026-12-31?', resolution: 0 },
];

const forecaster = async (question) => {
  // your model returns a probability in [0, 1]
  return 0.72;
};

const scorecard = await runHarness({ forecaster, corpus, concurrency: 4 });
// {
//   results: [{ question, probability, resolution, brier, logScore }, ...],
//   summary: { n, brier, logScore, ece }
// }
```

## API

### `brier(prob, outcome) → number`
Brier score for a binary forecast: `(prob - outcome)^2`. Lower is better. `0` is perfect, `1` is worst.

### `logScore(prob, outcome) → number`
Log score floored at `1e-9` to guard `log(0)`. `outcome === 1 ? log(prob) : log(1 - prob)`. Higher (less negative) is better.

### `ece(forecasts, bins = 10) → number`
Expected Calibration Error. Equal-width binning on `[0, 1]`. `forecasts: [{ probability, resolution }]`. Returns `Σ (binWeight × |empiricalFreq − meanPredicted|)`. `0` = perfectly calibrated.

### `reliabilityDiagram(forecasts, bins = 10) → Array`
Returns `[{ bin, meanPredicted, empiricalFreq, count }]`. Plot `empiricalFreq` vs `meanPredicted` — a perfectly calibrated forecaster lies on the diagonal.

### `aggregate(results) → { n, brier, logScore, ece }`
Summary stats over an array of `{ probability, resolution, brier, logScore }` rows.

### `runHarness({ forecaster, corpus, concurrency = 4 }) → Promise<Scorecard>`
Calls `forecaster(question)` once per corpus entry with bounded parallelism. Errors from an individual forecaster call are captured per row — they do not crash the whole run.

`corpus` entries must provide `{ resolution: 0 | 1 }` and any fields your forecaster consumes.

## Scoring theory

The **Brier score** is a strictly proper scoring rule (Brier 1950) — the unique expected-loss-minimising forecast under a symmetric quadratic loss is the true probability, so miscalibrated or overconfident predictions are penalised in expectation.

The **log score** is also strictly proper and connects to cross-entropy / KL divergence, but is unbounded near `{0, 1}` — we floor at `1e-9` for numerical safety.

**ECE** measures miscalibration specifically: bin forecasts by predicted probability, compare the empirical positive rate to the average predicted probability inside each bin, weight by bin size. Complements Brier (which mixes calibration and resolution).

## Testing

```bash
npm test
```

## License

Apache-2.0 — see [LICENSE](./LICENSE). See [CONTRIBUTING.md](./CONTRIBUTING.md) to propose changes.
