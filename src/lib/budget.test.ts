import { describe, expect, it } from "vitest";
import { budgetWarning, periodRange } from "@/lib/budget";

describe("budget warning", () => {
  it("warns when no budget line covers the claim", () => {
    expect(budgetWarning(1000, null, 0)).toMatch(/No budget line/);
  });

  it("warns when the claim is above what remains", () => {
    expect(budgetWarning(800, 1000, 400)).toMatch(/remaining budget/);
  });

  it("stays quiet when the claim fits the remaining budget", () => {
    expect(budgetWarning(500, 1000, 400)).toBeNull();
  });
});

describe("period range", () => {
  it("builds a calendar month", () => {
    expect(periodRange("month", 2026, 2)).toEqual({ start: "2026-02-01", end: "2026-02-28" });
  });

  it("builds a calendar quarter", () => {
    expect(periodRange("quarter", 2026, 2)).toEqual({ start: "2026-04-01", end: "2026-06-30" });
  });
});
