export function inr(n: number | null | undefined) {
  if (n === null || n === undefined) return null;
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function shortDate(iso: string | null | undefined) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export const SECTOR_GROUPS = ["All", "Consumer", "Finance", "Energy", "Defence & tech"] as const;

export const PLANS = {
  pro: { name: "Pro", monthly: 499, yearly: 4999 },
  elite: { name: "Elite", monthly: 1499, yearly: 14999 },
} as const;
