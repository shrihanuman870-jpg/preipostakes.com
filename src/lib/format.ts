export function inr(n: number | null | undefined) {
  if (n === null || n === undefined) return null;
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function shortDate(iso: string | null | undefined) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export const SECTOR_GROUPS = ["All", "Consumer", "Finance", "Energy", "Defence & tech"] as const;

/**
 * Pricing logic: Pro is ₹499 month-to-month, or ₹199/month when paid yearly (₹2,388).
 * Elite bundles Pro + one 30-min expert call every month (a ₹999 call on its own) + priority support:
 * ₹1,499 month-to-month, or ₹799/month when paid yearly (₹9,588).
 */
export const PLANS = {
  pro: { name: "Pro", monthly: 499, yearly: 2388, yearlyPerMonth: 199 },
  elite: { name: "Elite", monthly: 1499, yearly: 9588, yearlyPerMonth: 799 },
} as const;
