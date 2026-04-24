import { describe, it, expect, vi } from 'vitest';
import { runHarness } from '../src/harness.js';

const makeCorpus = (n) =>
  Array(n)
    .fill(null)
    .map((_, i) => ({ id: `q${i}`, resolution: i % 2 }));

describe('runHarness', () => {
  it('calls forecaster exactly once per corpus entry', async () => {
    const forecaster = vi.fn(async () => 0.5);
    const corpus = makeCorpus(10);

    const scorecard = await runHarness({ forecaster, corpus, concurrency: 4 });

    expect(forecaster).toHaveBeenCalledTimes(10);
    expect(scorecard.results).toHaveLength(10);
    const ids = scorecard.results.map((r) => r.question.id).sort();
    expect(ids).toEqual(corpus.map((q) => q.id).sort());
  });

  it('respects the concurrency bound', async () => {
    let inFlight = 0;
    let peak = 0;
    const forecaster = async () => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await new Promise((r) => setTimeout(r, 5));
      inFlight--;
      return 0.5;
    };

    await runHarness({ forecaster, corpus: makeCorpus(20), concurrency: 3 });
    expect(peak).toBeLessThanOrEqual(3);
    expect(peak).toBeGreaterThan(0);
  });

  it('captures per-question errors without crashing the whole run', async () => {
    const forecaster = vi.fn(async (q) => {
      if (q.id === 'q2') throw new Error('model blew up on q2');
      return 0.6;
    });
    const corpus = makeCorpus(5);

    const scorecard = await runHarness({ forecaster, corpus, concurrency: 2 });

    expect(scorecard.results).toHaveLength(5);
    const q2Row = scorecard.results.find((r) => r.question.id === 'q2');
    expect(q2Row).toBeDefined();
    expect(q2Row.error).toBeDefined();
    expect(q2Row.error).toMatch(/q2/);
    expect(q2Row.probability).toBeNull();
    const otherRows = scorecard.results.filter((r) => r.question.id !== 'q2');
    otherRows.forEach((r) => {
      expect(r.error).toBeUndefined();
      expect(r.probability).toBe(0.6);
      expect(typeof r.brier).toBe('number');
    });
  });

  it('returns an aggregate summary computed only over successful rows', async () => {
    const forecaster = async (q) => {
      if (q.id === 'q1') throw new Error('bad');
      return q.resolution === 1 ? 0.9 : 0.1;
    };
    const corpus = [
      { id: 'q0', resolution: 1 },
      { id: 'q1', resolution: 0 },
      { id: 'q2', resolution: 1 },
      { id: 'q3', resolution: 0 },
    ];

    const scorecard = await runHarness({ forecaster, corpus, concurrency: 2 });

    expect(scorecard.summary.n).toBe(3);
    expect(scorecard.summary.brier).toBeCloseTo(0.01, 10);
    expect(scorecard.summary.ece).toBeGreaterThanOrEqual(0);
  });

  it('handles empty corpus cleanly', async () => {
    const forecaster = vi.fn(async () => 0.5);
    const scorecard = await runHarness({ forecaster, corpus: [], concurrency: 4 });

    expect(forecaster).not.toHaveBeenCalled();
    expect(scorecard.results).toEqual([]);
    expect(scorecard.summary.n).toBe(0);
    expect(scorecard.summary.brier).toBeNull();
  });
});
