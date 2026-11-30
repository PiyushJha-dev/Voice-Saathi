/** Sample electricity bill. No real utility or payment system is contacted. */
export const BILL = {
  consumerName: "Ramesh Kumar",
  provider: "Demo Bijli Board",
  consumerNumberLast4: "4821",
  amount: 850,
  /** ISO date: 30 November 2026 */
  dueDate: "2026-11-30",
} as const;

/** Whole days from today to the due date. Negative means the date has passed. */
export function daysUntilDue(now: number, dueDate: string = BILL.dueDate): number {
  const [year, month, day] = dueDate.split("-").map(Number);
  const today = new Date(now);
  const due = Date.UTC(year, month - 1, day);
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((due - start) / 86_400_000);
}
