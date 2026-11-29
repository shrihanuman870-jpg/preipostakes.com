/**
 * Learn Academy content. Every lesson embeds a YouTube video from a different public channel
 * (credited by YouTube in the player) plus our own notes. Replace any video from Admin → Courses.
 */
export type SeedLesson = { slug: string; title: string; is_free: boolean; video_url: string | null; minutes: number; body: string };
export type SeedCourse = { slug: string; title: string; description: string; color: string; level: string; lessons: SeedLesson[] };

const yt = (id: string) => `https://www.youtube.com/watch?v=${id}`;

export const seedCourses: SeedCourse[] = [
  {
    slug: "unlisted-shares-basics",
    title: "What are unlisted & pre-IPO shares?",
    description: "How the unlisted market works, who sells, who buys and why prices differ from IPO prices.",
    color: "#0B1B2B",
    level: "Beginner",
    lessons: [
      {
        slug: "introduction",
        title: "Introduction: the market before the stock market",
        is_free: true,
        video_url: yt("zllbZXZfTnE"),
        minutes: 10,
        body: "Unlisted shares are shares of companies that are not traded on NSE or BSE. They are usually held by founders, employees (through ESOPs), early investors and funds.\n\nWhen some of these holders want to sell before an IPO, the shares change hands privately through dealers and platforms. Buyers hope the company will list at a higher value later; sellers want cash now.\n\nIn this course you will learn who the buyers and sellers are, how prices are formed without an exchange, and why the unlisted price is often different from the IPO price.",
      },
      {
        slug: "who-sells",
        title: "Buying shares before the IPO: how it really works",
        is_free: false,
        video_url: yt("q-5kaqb2jPM"),
        minutes: 14,
        body: "Most supply comes from employees selling ESOP shares, early angel investors taking profits, and funds reaching the end of their life. Understanding the seller helps you judge how much supply exists and why the price may move.",
      },
      {
        slug: "how-prices-form",
        title: "Valuation & pricing: why unlisted prices are so ambiguous",
        is_free: false,
        video_url: yt("5pEAZH2-2pY"),
        minutes: 16,
        body: "There is no order book. Dealers quote prices based on recent deals, demand and IPO news. Prices can run far ahead of fair value when a company is popular, as HDB Financial showed in 2025.",
      },
      {
        slug: "the-sceptics-view",
        title: "The sceptic's view: are investors overpaying before IPOs?",
        is_free: false,
        video_url: yt("WBRd28cdkpg"),
        minutes: 12,
        body: "A veteran investor's case for caution. Listen to the counter-argument before you invest, and compare it with the success stories on this site.",
      },
    ],
  },
  {
    slug: "demat-transfer",
    title: "How a demat transfer works",
    description: "Client Master List, deal notes, off-market transfers and checking your credit.",
    color: "#1E4E8C",
    level: "Beginner",
    lessons: [
      {
        slug: "the-documents",
        title: "Unlisted shares in your demat account",
        is_free: true,
        video_url: yt("85bnbwOUiHE"),
        minutes: 6,
        body: "To buy unlisted shares you need a demat account, your PAN, your Client Master List (CML) from your broker, and bank proof. The seller sends a deal note with the ISIN, quantity, price and the seller's bank details.\n\nPayment should always go to the account named on the deal note, and the name should match the company or person selling. Never pay into an unrelated personal account.",
      },
      {
        slug: "off-market-transfer",
        title: "Off-market transfer step by step (CDSL)",
        is_free: false,
        video_url: yt("hotgNzpR9qg"),
        minutes: 9,
        body: "After payment, the seller instructs their depository participant to transfer the shares to the DP ID and client ID on your CML. The shares usually appear in your demat within one to three working days.",
      },
      {
        slug: "selling-unlisted-shares",
        title: "How to sell your unlisted shares (NSDL & CDSL)",
        is_free: false,
        video_url: yt("-ajBTXe-PK4"),
        minutes: 10,
        body: "Selling is the same process in reverse: agree a price with the buyer, receive their CML, transfer from your demat, and receive payment. Keep the deal note and transfer confirmation for your tax records.",
      },
    ],
  },
  {
    slug: "reading-a-drhp",
    title: "Reading a DRHP",
    description: "Find the numbers that matter in an IPO draft document in 20 minutes.",
    color: "#0E7A55",
    level: "Intermediate",
    lessons: [
      {
        slug: "where-to-start",
        title: "DRHP explained in plain language",
        is_free: true,
        video_url: yt("xNWCdrdzsBA"),
        minutes: 8,
        body: "A Draft Red Herring Prospectus (DRHP) is the document a company files with SEBI before its IPO. Start with four sections: the offer structure (how much is fresh issue vs offer for sale), risk factors, the summary of financials, and the list of selling shareholders.\n\nThese four sections tell you who is getting money from the IPO, how the business is doing, and what could go wrong.",
      },
      {
        slug: "valuation-check",
        title: "How to read an RHP: the 5 sections that matter",
        is_free: false,
        video_url: yt("dZ2f5bv1JpY"),
        minutes: 15,
        body: "Compare the price you are paying with the company's earnings and book value, and with the same ratios for listed competitors. If the unlisted price implies a much higher multiple than peers, ask why.",
      },
    ],
  },
  {
    slug: "lock-in-rules",
    title: "Lock-in rules after IPO",
    description: "Why pre-IPO shareholders usually wait six months, and what that means for you.",
    color: "#7A5A00",
    level: "Beginner",
    lessons: [
      {
        slug: "six-month-lock-in",
        title: "IPO lock-in periods explained",
        is_free: true,
        video_url: yt("zr0YThgNAlw"),
        minutes: 11,
        body: "Under SEBI's ICDR rules, most pre-IPO shareholders cannot sell their shares for six months from the IPO allotment date. If you buy unlisted shares just before an IPO, you will not be able to sell on listing day.\n\nWhen NSE listed in 2026, around 70,000 retail investors who bought in the unlisted market were locked in until March 2027. Plan for the price to move during the lock-in.",
      },
      {
        slug: "grey-market-premium",
        title: "Grey market premium (GMP): signal or trap?",
        is_free: false,
        video_url: yt("58vglOnbQHY"),
        minutes: 9,
        body: "GMP is the unofficial premium at which IPO shares trade before listing. It is unregulated, offers no investor protection, and has often been wrong. Treat it as gossip, not data.",
      },
    ],
  },
  {
    slug: "tax-on-unlisted-shares",
    title: "Tax on unlisted shares",
    description: "Holding periods, capital gains and what changes after listing.",
    color: "#5B2A86",
    level: "Intermediate",
    lessons: [
      {
        slug: "basics",
        title: "Taxation on unlisted shares, explained",
        is_free: true,
        video_url: yt("1lWgIQRR3Bo"),
        minutes: 12,
        body: "Tax treatment depends on how long you hold the shares and whether they are listed when you sell. Rules change with each Budget, so confirm the current holding periods and rates with a chartered accountant before you invest.",
      },
      {
        slug: "reporting-in-itr",
        title: "Declaring unlisted shares in your ITR",
        is_free: false,
        video_url: yt("ACXEqM9rKi0"),
        minutes: 5,
        body: "Unlisted shareholdings and sales must be reported in your income tax return. Keep deal notes, transfer statements and bank records for every purchase and sale.",
      },
    ],
  },
  {
    slug: "spotting-red-flags",
    title: "Spotting red flags",
    description: "Assured-return promises, personal bank accounts and other warning signs.",
    color: "#9B1C1C",
    level: "Essential",
    lessons: [
      {
        slug: "warning-signs",
        title: "How to avoid fraud in the unlisted market",
        is_free: true,
        video_url: yt("rQrtlKz1ToM"),
        minutes: 18,
        body: "Walk away if someone promises guaranteed returns, asks you to pay a personal account, pushes you to pay the same day, will not share a deal note, cannot give the ISIN, offers prices far below every other dealer, or says the deal is SEBI-approved.\n\nSEBI has repeatedly warned investors about unauthorised platforms dealing in unlisted securities.",
      },
      {
        slug: "dont-chase-hype",
        title: "Why you shouldn't chase pre-IPO hype",
        is_free: false,
        video_url: yt("KwwQRPs4iXE"),
        minutes: 13,
        body: "The promise of massive listing gains is what makes the unlisted market dangerous. Size every investment as money you can afford to lock away for years, or lose.",
      },
    ],
  },
];

export const videoId = (url: string | null | undefined) => url?.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)?.[1] ?? null;
export const thumb = (url: string | null | undefined) => {
  const id = videoId(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
};
