export function budgetWarning(amount: number, budget: number | null, paid: number) {
  if (budget === null) {
    return "No budget line covers this department, category, and date.";
  }
  const remaining = budget - paid;
  if (amount > remaining) {
    return `This claim is above the remaining budget of ${remaining.toLocaleString()} FCFA.`;
  }
  return null;
}

function iso(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function periodRange(kind: "month" | "quarter", year: number, index: number) {
  if (kind === "month") {
    const start = new Date(Date.UTC(year, index - 1, 1));
    const end = new Date(Date.UTC(year, index, 0));
    return { start: iso(start), end: iso(end) };
  }
  const startMonth = (index - 1) * 3;
  const start = new Date(Date.UTC(year, startMonth, 1));
  const end = new Date(Date.UTC(year, startMonth + 3, 0));
  return { start: iso(start), end: iso(end) };
}
