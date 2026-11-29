/**
 * Starter Learn Academy content. Used as demo data before Supabase is connected,
 * and loaded into the database by supabase/seed_courses.sql.
 * Replace the intro video with the client's own video when it is recorded.
 */
export type SeedLesson = { slug: string; title: string; is_free: boolean; video_url: string | null; body: string };
export type SeedCourse = { slug: string; title: string; description: string; color: string; lessons: SeedLesson[] };

// Placeholder intro video (embedded from YouTube, credited to its channel).
export const INTRO_VIDEO = "https://www.youtube.com/watch?v=zllbZXZfTnE";

export const seedCourses: SeedCourse[] = [
  {
    slug: "unlisted-shares-basics",
    title: "What are unlisted & pre-IPO shares?",
    description: "How the unlisted market works, who sells, who buys and why prices differ from IPO prices.",
    color: "#0B1B2B",
    lessons: [
      {
        slug: "introduction",
        title: "Introduction: the market before the stock market",
        is_free: true,
        video_url: INTRO_VIDEO,
        body: "Unlisted shares are shares of companies that are not traded on NSE or BSE. They are usually held by founders, employees (through ESOPs), early investors and funds.\n\nWhen some of these holders want to sell before an IPO, the shares change hands privately through dealers and platforms. Buyers hope the company will list at a higher value later; sellers want cash now.\n\nIn this course you will learn who the buyers and sellers are, how prices are formed without an exchange, and why the unlisted price is often different from the IPO price.",
      },
      {
        slug: "who-sells",
        title: "Who sells unlisted shares and why",
        is_free: false,
        video_url: null,
        body: "Most supply comes from employees selling ESOP shares, early angel investors taking profits, and funds reaching the end of their life. Understanding the seller helps you judge how much supply exists and why the price may move.",
      },
      {
        slug: "how-prices-form",
        title: "How unlisted prices are formed",
        is_free: false,
        video_url: null,
        body: "There is no order book. Dealers quote prices based on recent deals, demand and IPO news. Prices can run far ahead of fair value when a company is popular, as HDB Financial showed in 2025.",
      },
    ],
  },
  {
    slug: "demat-transfer",
    title: "How a demat transfer works",
    description: "Client Master List, deal notes, off-market transfers and checking your credit.",
    color: "#1E4E8C",
    lessons: [
      {
        slug: "the-documents",
        title: "The documents you need",
        is_free: true,
        video_url: null,
        body: "To buy unlisted shares you need a demat account, your PAN, your Client Master List (CML) from your broker, and bank proof. The seller sends a deal note with the ISIN, quantity, price and the seller's bank details.\n\nPayment should always go to the account named on the deal note, and the name should match the company or person selling. Never pay into an unrelated personal account.",
      },
      {
        slug: "off-market-transfer",
        title: "Off-market transfer step by step",
        is_free: false,
        video_url: null,
        body: "After payment, the seller instructs their depository participant to transfer the shares to the DP ID and client ID on your CML. The shares usually appear in your demat within one to three working days.",
      },
    ],
  },
  {
    slug: "reading-a-drhp",
    title: "Reading a DRHP",
    description: "Find the numbers that matter in an IPO draft document in 20 minutes.",
    color: "#0E7A55",
    lessons: [
      {
        slug: "where-to-start",
        title: "Where to start in a 400-page document",
        is_free: true,
        video_url: null,
        body: "A Draft Red Herring Prospectus (DRHP) is the document a company files with SEBI before its IPO. Start with four sections: the offer structure (how much is fresh issue vs offer for sale), risk factors, the summary of financials, and the list of selling shareholders.\n\nThese four sections tell you who is getting money from the IPO, how the business is doing, and what could go wrong.",
      },
      {
        slug: "valuation-check",
        title: "Checking valuation against listed peers",
        is_free: false,
        video_url: null,
        body: "Compare the price you are paying with the company's earnings and book value, and with the same ratios for listed competitors. If the unlisted price implies a much higher multiple than peers, ask why.",
      },
    ],
  },
  {
    slug: "lock-in-rules",
    title: "Lock-in rules after IPO",
    description: "Why pre-IPO shareholders usually wait six months, and what that means for you.",
    color: "#7A5A00",
    lessons: [
      {
        slug: "six-month-lock-in",
        title: "The six-month lock-in",
        is_free: true,
        video_url: null,
        body: "Under SEBI's ICDR rules, most pre-IPO shareholders cannot sell their shares for six months from the IPO allotment date. If you buy unlisted shares just before an IPO, you will not be able to sell on listing day.\n\nPlan for the possibility that the share price falls during the lock-in.",
      },
    ],
  },
  {
    slug: "tax-on-unlisted-shares",
    title: "Tax on unlisted shares",
    description: "Holding periods, capital gains and what changes after listing.",
    color: "#5B2A86",
    lessons: [
      {
        slug: "basics",
        title: "Tax basics for unlisted shares",
        is_free: true,
        video_url: null,
        body: "Tax treatment depends on how long you hold the shares and whether they are listed when you sell. Rules change with each Budget, so confirm the current holding periods and rates with a chartered accountant before you invest.",
      },
    ],
  },
  {
    slug: "spotting-red-flags",
    title: "Spotting red flags",
    description: "Assured-return promises, personal bank accounts and other warning signs.",
    color: "#9B1C1C",
    lessons: [
      {
        slug: "warning-signs",
        title: "Seven warning signs",
        is_free: true,
        video_url: null,
        body: "Walk away if someone promises guaranteed returns, asks you to pay a personal account, pushes you to pay the same day, will not share a deal note, cannot give the ISIN, offers prices far below every other dealer, or says the deal is SEBI-approved.\n\nSEBI has repeatedly warned investors about unauthorised platforms dealing in unlisted securities.",
      },
    ],
  },
];
