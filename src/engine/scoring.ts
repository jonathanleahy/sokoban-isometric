/**
 * Calculate star rating based on move count relative to par.
 * 3 stars: moves <= par
 * 2 stars: moves > par AND moves <= floor(par * 1.5)
 * 1 star:  moves > floor(par * 1.5)
 */
export function calculateStarRating(moves: number, par: number): number {
  if (moves <= par) return 3;
  if (moves <= Math.floor(par * 1.5)) return 2;
  return 1;
}
