import { describe, expect, it } from 'vitest';
import { SppbScoring } from './sppb-scoring';

describe('SppbScoring (points)', () => {
  it('sums the points from all three balance stances', () => {
    expect(SppbScoring.balanceSectionScore(1, 1, 2)).toBe(4);
  });

  it('uses the higher gait trial score regardless of trial order', () => {
    expect(SppbScoring.speedSectionScore(2, 4)).toBe(4);
    expect(SppbScoring.speedSectionScore(4, 2)).toBe(4);
  });

  it('adds section scores for subtotals and final totals', () => {
    expect(SppbScoring.totalScore(3, 4)).toBe(7);
    expect(SppbScoring.totalScore(3, 4, 2)).toBe(9);
    expect(SppbScoring.totalScore(0, 0, 0)).toBe(0);
  });
});

describe('SppbScoring (elapsed milliseconds)', () => {
  it.each([
    [0, 'ignore'],
    [999, 'ignore'],
    [1000, 'unable'],
    [1001, 'unable'],
    [9999, 'unable'],
    [10000, 'advance'],
    [10001, 'advance'],
    [NaN, 'advance']
  ])('classifies a side-by-side stop at %s ms as %s', (elapsedMs, outcome) => {
    expect(SppbScoring.sideBySideStopOutcome(elapsedMs)).toBe(outcome);
  });

  it.each([
    [0, 0, true],
    [9999, 0, true],
    [10000, 1, false],
    [10001, 1, false],
    [NaN, 0, false]
  ])('scores semi-tandem at %s ms as %s (skip: %s)', (elapsedMs, score, skip) => {
    expect(SppbScoring.semiTandemScore(elapsedMs)).toBe(score);
    expect(SppbScoring.semiTandemShouldSkip(elapsedMs)).toBe(skip);
  });

  it.each([
    [0, 0],
    [2999, 0],
    [3000, 1],
    [3001, 1],
    [9999, 1],
    [10000, 2],
    [10001, 2],
    [NaN, 0]
  ])('scores tandem at %s ms as %s', (elapsedMs, score) => {
    expect(SppbScoring.tandemScore(elapsedMs)).toBe(score);
  });

  it.each([
    [0, 4],
    [4819, 4],
    [4820, 3],
    [4821, 3],
    [6199, 3],
    [6200, 3],
    [6201, 2],
    [8699, 2],
    [8700, 2],
    [8701, 1],
    [NaN, 1]
  ])('scores a timed speed trial at %s ms as %s', (elapsedMs, score) => {
    expect(SppbScoring.speedScore(elapsedMs)).toBe(score);
  });

  it.each([
    [0, 4],
    [11189, 4],
    [11190, 3],
    [11191, 3],
    [13689, 3],
    [13690, 3],
    [13691, 2],
    [16689, 2],
    [16690, 2],
    [16691, 1],
    [59989, 1],
    [59990, 1],
    [59991, 0],
    [59999, 0],
    [60000, 0],
    [60001, 0],
    [NaN, 0]
  ])('scores a timed chair stand at %s ms as %s', (elapsedMs, score) => {
    expect(SppbScoring.chairStandScore(elapsedMs)).toBe(score);
  });
});
