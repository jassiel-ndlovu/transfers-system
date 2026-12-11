import { describe, expect, test } from "vitest";
import { calculateFee } from "../lib/fees";

describe("calculateFee", () => {
  // Cases from the brief.
  test.each([
    [10.0, 2.0],
    [50.0, 2.0],
    [66.67, 2.0],
    [100.0, 3.0],
    [1000.0, 30.0],
  ])("charges the expected fee on %d", (amount, fee) => {
    expect(calculateFee(amount)).toBe(fee);
  });

  test("keeps the cents", () => {
    expect(calculateFee(250)).toBe(7.5);
  });

  test("rounds half a cent up", () => {
    expect(calculateFee(83.5)).toBe(2.51);
  });

  test("rises above the minimum once 3% rounds past 2.00", () => {
    expect(calculateFee(66.83)).toBe(2.0);
    expect(calculateFee(66.84)).toBe(2.01);
  });
});
