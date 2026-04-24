// anima-eval/src/harness.js
// Concurrency-bounded runner. Calls forecaster(question) once per corpus entry.
// Per-question errors are captured, not thrown — the whole run never crashes
// on a single bad forecaster response.

import { brier, logScore, aggregate } from './scorer.js';

const scoreOne = async (forecaster, question) => {
  try {
    const probability = await forecaster(question);
    const resolution = question.resolution;
    return {
      question,
      probability,
      resolution,
      brier: brier(probability, resolution),
      logScore: logScore(probability, resolution),
    };
  } catch (err) {
    return {
      question,
      probability: null,
      resolution: question.resolution,
      error: err && err.message ? err.message : String(err),
    };
  }
};

export const runHarness = async ({ forecaster, corpus, concurrency = 4 } = {}) => {
  if (typeof forecaster !== 'function') {
    throw new TypeError('runHarness: forecaster must be a function');
  }
  if (!Array.isArray(corpus)) {
    throw new TypeError('runHarness: corpus must be an array');
  }
  const n = corpus.length;
  const results = new Array(n);

  if (n === 0) {
    return { results: [], summary: aggregate([]) };
  }

  const width = Math.max(1, Math.min(concurrency | 0 || 4, n));
  let next = 0;

  const worker = async () => {
    while (true) {
      const i = next++;
      if (i >= n) return;
      results[i] = await scoreOne(forecaster, corpus[i]);
    }
  };

  const workers = Array.from({ length: width }, () => worker());
  await Promise.all(workers);

  const successes = results.filter((r) => r.error === undefined);
  return {
    results,
    summary: aggregate(successes),
  };
};
