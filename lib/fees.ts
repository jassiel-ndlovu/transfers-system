const FEE_PERCENT = 3;
const MIN_FEE_CENTS = 200;

/**
 * Returns the transfer fee in USD: 3% of the amount, with a 2.00 minimum.
 *
 * Corrections to the original Python function:
 * - The rate was 0.3 (30%). It should be 0.03 (3%).
 * - The fee is now rounded to 2 decimal places before the minimum check.
 * - `fee == 2` compared instead of assigning, so the minimum was never applied.
 * - `round(fee)` rounded to whole dollars and lost the cents.
 */
export function calculateFee(amount: number): number {
  // Whole cents avoid float errors: 2.505 is stored as 2.50499..., which rounds down.
  const amountCents = Math.round(amount * 100);
  let feeCents = Math.round((amountCents * FEE_PERCENT) / 100);

  if (feeCents < MIN_FEE_CENTS) {
    feeCents = MIN_FEE_CENTS;
  }

  return feeCents / 100;
}
