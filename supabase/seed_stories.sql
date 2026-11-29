-- Starter success stories / case studies, written from public reporting (sources linked).
-- Run after schema.sql. Investor testimonials from your own clients go in as type 'story' with consent_on_file = true.

insert into public.posts (type, slug, title, summary, body, source_url, source_name, is_premium, published_at) values
(
  'case_study',
  'info-edge-zomato-early-investor',
  'Info Edge and Zomato: how an early ₹4.7 crore bet grew more than 1,000 times',
  'Info Edge backed Zomato when it was a small restaurant-listing startup. By the time Zomato listed in July 2021, that early stake had grown into one of the biggest wins in Indian startup investing.',
  'Info Edge, the company behind Naukri.com, was one of Zomato''s first institutional backers. Its first investment was about ₹4.7 crore, made when Zomato was still a small restaurant-discovery site.

Info Edge kept investing across later rounds, putting in roughly ₹144 crore in total, and stayed the largest shareholder going into the IPO with about 18.5% of the company.

Zomato''s IPO was priced at ₹76 per share in July 2021. At that price, Info Edge''s holding was valued at around ₹9,455 crore. The stock then opened at ₹116 on listing day, a premium of about 53% to the issue price, and Info Edge''s founder noted that the first ₹4.7 crore cheque had grown more than 1,000 times.

What this story teaches: early private investments can create extraordinary value, but they need a long holding period (more than a decade here), the patience to stay invested through tough years, and the willingness to accept that most early bets do not turn out like Zomato.',
  'https://yourstory.com/2021/07/early-backers-info-edge-sequoia-to-make-big-return',
  'YourStory',
  false,
  now() - interval '3 days'
),
(
  'case_study',
  'nsdl-unlisted-to-listed',
  'NSDL: unlisted buyers who got in early gained; those who chased the peak did not',
  'NSDL''s unlisted shares traded around ₹800–850 in April 2025, spiked to about ₹1,275 in June, and the IPO came at ₹800. The stock listed at ₹880 and later rallied past ₹1,400. Entry price decided everything.',
  'National Securities Depository Ltd (NSDL), India''s largest depository, was one of the most-watched names in the unlisted market in 2025.

In early April 2025 its unlisted shares were changing hands at around ₹800–850. As IPO excitement built, the unlisted price climbed to a peak of about ₹1,275 in June, then cooled to around ₹1,025 before the IPO was announced.

The IPO price band was ₹760–800, roughly 22% below the unlisted price at that time. The issue was priced at ₹800 and the shares listed on 6 August 2025 at ₹880, a 10% premium. In the weeks after listing the stock rallied further, touching about ₹1,425.

What this story teaches: investors who bought in the unlisted market at ₹800–850 and held through the six-month lock-in did well. Investors who bought near the ₹1,275 peak were sitting on a loss at the IPO price and depended on the post-listing rally to recover. In pre-IPO investing, the price you pay matters as much as the company you pick.',
  'https://www.angelone.in/news/nsdl-ipo-price-band-set-at-760-800-faces-22-discount-to-unlisted-value',
  'Angel One',
  false,
  now() - interval '2 days'
),
(
  'case_study',
  'hdb-financial-unlisted-reality-check',
  'HDB Financial: a reality check for unlisted-share buyers',
  'Thousands of investors bought HDB Financial''s unlisted shares at ₹1,200–1,350 or more. The IPO was priced at ₹740, wiping out a large part of their paper value before the stock even listed.',
  'HDB Financial Services, the lending arm of HDFC Bank, was a favourite in the unlisted market because of its parent''s reputation. Unlisted shares traded at ₹1,200–1,350 in the months before the IPO, and some buyers paid even more.

In June 2025 the company set its IPO price band at ₹700–740 per share. For investors who had paid ₹1,200–1,350, that meant a notional loss of roughly 38–48% before listing day. Filings showed nearly 50,000 individual shareholders at the time, many of whom had bought in the unlisted market.

The shares listed on 2 July 2025 at ₹835, about 13% above the IPO price, which was good news for IPO applicants but still far below what many unlisted buyers had paid. Bankers explained that unlisted prices are set by buyers and sellers without any input from the company, while the IPO price is discovered from institutional investors.

What this story teaches: a strong brand does not guarantee a profit. Unlisted prices can run far ahead of fair value, and the IPO can be priced well below them. Always compare the unlisted price with the company''s financials and listed peers before buying, and only invest money you can afford to lock away.',
  'https://www.niftytrader.in/content/hdb-financial-ipo-pricing-jolts-50000-early-investors-with-up-to-48-notional-loss',
  'NiftyTrader',
  false,
  now() - interval '1 day'
)
on conflict (slug) do nothing;
