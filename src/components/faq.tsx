import { abs, jsonLd, SITE_NAME, SITE_DESCRIPTION } from "@/lib/site";

export const FAQS: [string, string][] = [
  [
    "What are unlisted and pre-IPO shares?",
    "They are shares of companies that are not traded on NSE or BSE, often companies preparing for an IPO. They are usually sold by employees (from ESOPs), early investors or funds, and are moved to the buyer's demat account by an off-market transfer.",
  ],
  [
    "Is it legal to buy unlisted shares in India?",
    "Yes. Buying shares of an unlisted public company through an off-market demat transfer is legal. But platforms that arrange these deals are not regulated by SEBI, and SEBI has warned investors about this. Always check the seller, the ISIN and the transfer before you pay.",
  ],
  [
    "How do I buy or sell through PreIPOStakes?",
    "Open the company's page and send an enquiry. Our team calls you and handles the deal offline. PreIPOStakes never collects money for shares on this website; membership fees are only for research, alerts, courses and calls.",
  ],
  [
    "What happens to my shares when the company lists?",
    "Your shares become listed shares in your demat account. Under SEBI rules, most pre-IPO shareholders who are not promoters have a lock-in of six months from the IPO allotment date, so you usually cannot sell straight away.",
  ],
  [
    "How are unlisted shares taxed?",
    "Under current rules, unlisted shares held for more than 24 months count as long-term, with capital gains taxed at 12.5%. Gains on shares held for 24 months or less are taxed at your income-tax slab rate. Tax rules change, so check with a tax adviser.",
  ],
  [
    "Is PreIPOStakes a broker or SEBI-registered adviser?",
    "No. PreIPOStakes is an information and introduction service. It is not a stock exchange, broker, research analyst or investment adviser, and nothing on the site is investment advice.",
  ],
  [
    "Are the prices on PreIPOStakes live?",
    "No. Prices are indicative dealer quotes, updated by our team. The actual deal price depends on the seller, the quantity and the market on the day.",
  ],
];

export function Faq() {
  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ];
  return (
    <section className="mx-auto max-w-[900px] px-5 py-16" aria-labelledby="faq-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <p className="text-[13px] font-semibold uppercase tracking-[.18em] text-gold-deep">Questions</p>
      <h2 id="faq-title" className="mt-2 font-display text-3xl font-bold tracking-tight md:text-4xl">Unlisted shares, answered</h2>
      <div className="mt-8 flex flex-col gap-3">
        {FAQS.map(([q, a]) => (
          <details key={q} className="group rounded-2xl border border-line bg-white px-5 py-1 open:pb-4">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-display text-[16.5px] font-semibold">
              {q}
              <span aria-hidden="true" className="text-2xl leading-none text-gold-deep transition group-open:rotate-45">+</span>
            </summary>
            <p className="text-[15.5px] leading-relaxed text-body">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/** Site-wide structured data for the home page. */
export function SiteJsonLd() {
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: abs("/"),
      logo: abs("/icon"),
      description: SITE_DESCRIPTION,
      email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "shrihanuman870@gmail.com",
      address: { "@type": "PostalAddress", addressLocality: "Thane", addressRegion: "Maharashtra", addressCountry: "IN" },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: abs("/"),
      inLanguage: "en-IN",
    },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(data)} />;
}
