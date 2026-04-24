// anima-eval — public surface
// Re-exports every documented function from scorer.js + harness.js.
// See README.md for API reference.

export {
  brier,
  logScore,
  ece,
  reliabilityDiagram,
  aggregate,
} from './scorer.js';

export { runHarness } from './harness.js';
