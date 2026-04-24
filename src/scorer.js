// anima-eval/src/scorer.js
// Pure, zero-dependency scoring primitives.

const LOG_FLOOR = 1e-9;

export const brier = (prob, outcome) => {
  const d = prob - outcome;
  return d * d;
};

export const logScore = (prob, outcome) => {
  const p = outcome === 1 ? prob : 1 - prob;
  return Math.log(Math.max(LOG_FLOOR, p));
};

const binIndex = (probability, bins) => {
  if (probability >= 1) return bins - 1;
  if (probability < 0) return 0;
  return Math.floor(probability * bins);
};

const binForecasts = (forecasts, bins) => {
  const buckets = Array.from({ length: bins }, () => ({
    sumPredicted: 0,
    sumResolution: 0,
    count: 0,
  }));
  for (const f of forecasts) {
    const idx = binIndex(f.probability, bins);
    const b = buckets[idx];
    b.sumPredicted += f.probability;
    b.sumResolution += f.resolution;
    b.count += 1;
  }
  return buckets;
};

export const ece = (forecasts, bins = 10) => {
  if (!forecasts || forecasts.length === 0) return 0;
  const buckets = binForecasts(forecasts, bins);
  const total = forecasts.length;
  let acc = 0;
  for (const b of buckets) {
    if (b.count === 0) continue;
    const meanPredicted = b.sumPredicted / b.count;
    const empiricalFreq = b.sumResolution / b.count;
    acc += (b.count / total) * Math.abs(meanPredicted - empiricalFreq);
  }
  return acc;
};

export const reliabilityDiagram = (forecasts, bins = 10) => {
  const buckets = binForecasts(forecasts || [], bins);
  return buckets.map((b, i) => ({
    bin: i,
    meanPredicted: b.count > 0 ? b.sumPredicted / b.count : 0,
    empiricalFreq: b.count > 0 ? b.sumResolution / b.count : 0,
    count: b.count,
  }));
};

export const aggregate = (results) => {
  if (!results || results.length === 0) {
    return { n: 0, brier: null, logScore: null, ece: null };
  }
  let sumBrier = 0;
  let sumLog = 0;
  for (const r of results) {
    sumBrier += r.brier;
    sumLog += r.logScore;
  }
  return {
    n: results.length,
    brier: sumBrier / results.length,
    logScore: sumLog / results.length,
    ece: ece(results, 10),
  };
};
