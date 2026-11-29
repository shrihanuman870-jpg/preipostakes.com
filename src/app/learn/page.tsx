import type { Metadata } from "next";
import { Eyebrow } from "@/components/ui";

export const metadata: Metadata = { title: "Learn Academy", description: "Short courses on unlisted shares, demat transfers, DRHPs, lock-in and tax." };

const COURSES = [
  ["What are unlisted & pre-IPO shares?", "How the unlisted market works, who sells, who buys and why prices differ."],
  ["How a demat transfer works", "Client Master List, deal notes, off-market transfers and how to check your credit."],
  ["Reading a DRHP", "Find the numbers that matter in an IPO draft document in 20 minutes."],
  ["Lock-in rules after IPO", "Why pre-IPO shareholders usually wait six months, and what that means for you."],
  ["Tax on unlisted shares", "Holding periods, capital gains and what changes after listing."],
  ["Spotting red flags", "Assured-return promises, personal bank accounts and other warning signs."],
];

export default function LearnPage() {
  return (
    <div className="mx-auto max-w-[1240px] px-5 py-14">
      <Eyebrow>Learn Academy</Eyebrow>
      <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">Learn before you invest</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-body">
        Short, plain-language courses. Module 1 of every course is free; Pro and Elite members get every module and a
        completion certificate.
      </p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {COURSES.map(([t, d], i) => (
          <div key={t} className="flex flex-col rounded-2xl border border-line bg-white p-6">
            <span className="font-display text-sm font-bold text-gold-deep">Course {String(i + 1).padStart(2, "0")}</span>
            <h2 className="mt-2 font-display text-lg font-semibold">{t}</h2>
            <p className="mt-2 flex-1 text-[15px] leading-relaxed text-body">{d}</p>
            <span className="mt-4 text-[13px] font-semibold text-muted">Coming soon</span>
          </div>
        ))}
      </div>
    </div>
  );
}
