import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateStarRating } from '../src/engine/scoring.js';

describe('calculateStarRating (TS-20)', () => {
  it('TS-20: returns 3 stars when moves <= par', () => {
    assert.equal(calculateStarRating(5, 5), 3);
    assert.equal(calculateStarRating(3, 5), 3);
    assert.equal(calculateStarRating(1, 10), 3);
  });

  it('returns 2 stars when moves > par and <= floor(par * 1.5)', () => {
    assert.equal(calculateStarRating(6, 5), 2);  // 6 > 5, 6 <= 7
    assert.equal(calculateStarRating(7, 5), 2);  // 7 > 5, 7 <= 7
    assert.equal(calculateStarRating(11, 10), 2); // 11 > 10, 11 <= 15
    assert.equal(calculateStarRating(15, 10), 2); // 15 > 10, 15 <= 15
  });

  it('returns 1 star when moves > floor(par * 1.5)', () => {
    assert.equal(calculateStarRating(8, 5), 1);  // 8 > 7
    assert.equal(calculateStarRating(16, 10), 1); // 16 > 15
    assert.equal(calculateStarRating(100, 10), 1);
  });

  it('handles edge cases', () => {
    assert.equal(calculateStarRating(0, 5), 3);   // 0 moves, perfect
    assert.equal(calculateStarRating(1, 1), 3);   // exact par
    // par=1, floor(1*1.5)=1, so 2 > 1 → 1 star
    assert.equal(calculateStarRating(2, 1), 1);
  });
});
