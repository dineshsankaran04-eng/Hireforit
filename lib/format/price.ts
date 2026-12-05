const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** Formats whole rupees with Indian digit grouping, e.g. 125000 -> "₹1,25,000". */
export function formatInr(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError("Price must be a non-negative number of rupees");
  }
  return inr.format(Math.round(amount));
}

/** Product rule: prices are always shown as "Starting from ₹X". */
export function startingFrom(amount: number): string {
  return `Starting from ${formatInr(amount)}`;
}

/** Short form for cards, matching the designs: "From ₹2,500". */
export function fromPrice(amount: number): string {
  return `From ${formatInr(amount)}`;
}
