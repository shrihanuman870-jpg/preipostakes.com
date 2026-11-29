import type { PricePoint } from "@/lib/types";
import { inr, shortDate } from "@/lib/format";

/** Small server-rendered line chart of admin-entered indicative prices. */
export function PriceChart({ points }: { points: PricePoint[] }) {
  if (points.length < 2) {
    return <p className="text-[15px] text-muted">Price history appears once the team has recorded at least two prices.</p>;
  }
  const W = 640, H = 200, P = 28;
  const prices = points.map((p) => Number(p.price));
  const min = Math.min(...prices), max = Math.max(...prices);
  const span = max - min || 1;
  const x = (i: number) => P + (i * (W - 2 * P)) / (points.length - 1);
  const y = (v: number) => H - P - ((v - min) * (H - 2 * P)) / span;
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(Number(p.price)).toFixed(1)}`).join(" ");
  const last = points[points.length - 1];

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Indicative price from ${inr(prices[0])} to ${inr(Number(last.price))}`}>
        <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="#E4DFD2" />
        <path d={d} fill="none" stroke="#0B1B2B" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx={x(points.length - 1)} cy={y(Number(last.price))} r="4.5" fill="#E9C46A" stroke="#0B1B2B" strokeWidth="2" />
        <text x={P} y={H - 8} fontSize="12" fill="#5E6B78">{shortDate(points[0].recorded_on)}</text>
        <text x={W - P} y={H - 8} fontSize="12" fill="#5E6B78" textAnchor="end">{shortDate(last.recorded_on)}</text>
        <text x={P} y={16} fontSize="12" fill="#5E6B78">{inr(max)}</text>
      </svg>
      <figcaption className="mt-1 text-[13px] text-muted">Indicative prices entered by the PreIPOStakes team; not traded prices.</figcaption>
    </figure>
  );
}
