import type { Metadata } from "next";
import { ContentIndex } from "@/components/content-pages";

export const metadata: Metadata = {
  title: "Daily pre-IPO news India",
  description: "Daily news on India's unlisted and pre-IPO market: IPO filings, SEBI approvals, funding rounds, results and listing dates.",
  alternates: { canonical: "/news" },
};

export default function NewsPage() {
  return (
    <ContentIndex
      types={["news"]}
      eyebrow="Today in pre-IPO"
      title="Daily pre-IPO news"
      intro="Only unlisted and pre-IPO news: IPO filings and approvals, funding rounds, valuation changes, results of covered companies, SEBI rules and listing dates. Summarised by our team, linked to the original source."
      emptyTitle="First news summaries coming soon"
      emptyText="Our team will publish pre-IPO news here every morning."
      dark
      videosTitle="Video briefings on the pre-IPO market"
      videos={[
        { id: "fsKl0kojAR0", title: "SEBI's crackdown on grey market premium: what it means for IPO investors" },
        { id: "FjIeCX8DQuc", title: "Who really pockets India's pre-IPO gains?" },
        { id: "DXheW6y_xFs", title: "Jio IPO's GMP: grey market premium explained" },
      ]}
    />
  );
}
