import { describe, it, expect } from 'vitest';
import {
  brier,
  logScore,
  ece,
  reliabilityDiagram,
  aggregate,
} from '../src/scorer.js';

describe('brier', () => {
  it('returns 0 for a perfect forecast', () => {
    expect(brier(1, 1)).toBe(0);
    expect(brier(0, 0)).toBe(0);
  });

  it('returns 1 for a maximally wrong forecast', () => {
    expect(brier(1, 0)).toBe(1);
    expect(brier(0, 1)).toBe(1);
  });

  it('returns 0.25 for the uninformative 0.5 forecast on either outcome', () => {
    expect(brier(0.5, 1)).toBeCloseTo(0.25, 12);
    expect(brier(0.5, 0)).toBeCloseTo(0.25, 12);
  });
});

describe('logScore', () => {
  it('returns log(prob) on outcome=1 and log(1-prob) on outcome=0', () => {
    expect(logScore(0.7, 1)).toBeCloseTo(Math.log(0.7), 12);
    expect(logScore(0.7, 0)).toBeCloseTo(Math.log(0.3), 12);
  });

  it('floors at 1e-9 to avoid -Infinity on outcome=1 when prob=0', () => {
    const s = logScore(0, 1);
    expect(Number.isFinite(s)).toBe(true);
    expect(s).toBeCloseTo(Math.log(1e-9), 10);
  });

  it('floors at 1e-9 to avoid -Infinity on outcome=0 when prob=1', () => {
    const s = logScore(1, 0);
    expect(Number.isFinite(s)).toBe(true);
    expect(s).toBeCloseTo(Math.log(1e-9), 10);
  });
});

describe('ece', () => {
  it('returns 0 for a perfectly calibrated forecaster', () => {
    const forecasts = [
      ...Array(7).fill({ probability: 0.7, resolution: 1 }),
      ...Array(3).fill({ probability: 0.7, resolution: 0 }),
    ];
    expect(ece(forecasts, 10)).toBeCloseTo(0, 12);
  });

  it('returns |p - empirical| for a single-bin miscalibration', () => {
    const forecasts = [
      ...Array(5).fill({ probability: 0.9, resolution: 1 }),
      ...Array(5).fill({ probability: 0.9, resolution: 0 }),
    ];
    expect(ece(forecasts, 10)).toBeCloseTo(0.4, 12);
  });

  it('weights bins by sample size when they disagree', () => {
    // Bin A: 1 forecast at 0.1, resolves 0 → |0.1 - 0.0| = 0.1
    // Bin B: 9 forecasts at 0.9, all resolve 1 → |0.9 - 1.0| = 0.1
    // Weighted: (1/10)*0.1 + (9/10)*0.1 = 0.1
    const forecasts = [
      { probability: 0.1, resolution: 0 },
      ...Array(9).fill({ probability: 0.9, resolution: 1 }),
    ];
    expect(ece(forecasts, 10)).toBeCloseTo(0.1, 12);
  });

  it('returns 0 on an empty input', () => {
    expect(ece([], 10)).toBe(0);
  });
});

describe('reliabilityDiagram', () => {
  it('returns exactly `bins` rows with monotonically increasing bin index', () => {
    const forecasts = Array(100)
      .fill(null)
      .map((_, i) => ({ probability: i / 100, resolution: i % 2 }));
    const diagram = reliabilityDiagram(forecasts, 10);
    expect(diagram).toHaveLength(10);
    diagram.forEach((row, i) => {
      expect(row.bin).toBe(i);
      expect(row).toHaveProperty('meanPredicted');
      expect(row).toHaveProperty('empiricalFreq');
      expect(row).toHaveProperty('count');
    });
  });

  it('places forecasts in the correct bin and computes empirical freq per bin', () => {
    const forecasts = [
      { probability: 0.15, resolution: 1 },
      { probability: 0.15, resolution: 0 },
      { probability: 0.85, resolution: 1 },
      { probability: 0.85, resolution: 1 },
      { probability: 0.85, resolution: 1 },
    ];
    const diagram = reliabilityDiagram(forecasts, 10);
    expect(diagram[1].count).toBe(2);
    expect(diagram[1].empiricalFreq).toBeCloseTo(0.5, 12);
    expect(diagram[1].meanPredicted).toBeCloseTo(0.15, 12);
    expect(diagram[8].count).toBe(3);
    expect(diagram[8].empiricalFreq).toBeCloseTo(1.0, 12);
    expect(diagram[0].count).toBe(0);
    expect(diagram[5].count).toBe(0);
  });
});

describe('aggregate', () => {
  it('summarises n, brier, logScore, ece over pre-scored rows', () => {
    const results = [
      { probability: 0.7, resolution: 1, brier: brier(0.7, 1), logScore: logScore(0.7, 1) },
      { probability: 0.3, resolution: 0, brier: brier(0.3, 0), logScore: logScore(0.3, 0) },
      { probability: 0.8, resolution: 1, brier: brier(0.8, 1), logScore: logScore(0.8, 1) },
    ];
    const summary = aggregate(results);
    expect(summary.n).toBe(3);
    expect(summary.brier).toBeCloseTo((brier(0.7, 1) + brier(0.3, 0) + brier(0.8, 1)) / 3, 12);
    expect(summary.logScore).toBeCloseTo((logScore(0.7, 1) + logScore(0.3, 0) + logScore(0.8, 1)) / 3, 12);
    expect(summary.ece).toBeGreaterThanOrEqual(0);
    expect(summary.ece).toBeLessThanOrEqual(1);
  });

  it('returns n=0 and null metrics on empty input', () => {
    const summary = aggregate([]);
    expect(summary.n).toBe(0);
    expect(summary.brier).toBeNull();
    expect(summary.logScore).toBeNull();
    expect(summary.ece).toBeNull();
  });
});
