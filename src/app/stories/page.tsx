import type { Metadata } from "next";
import { ContentIndex } from "@/components/content-pages";

export const metadata: Metadata = {
  title: "Unlisted share investor stories & case studies",
  description: "Real case studies of unlisted and pre-IPO investments in India: the big wins, the losses, and the lessons.",
  alternates: { canonical: "/stories" },
};

export default function StoriesPage() {
  return (
    <ContentIndex
      types={["story", "case_study"]}
      eyebrow="Success stories"
      title="Investors who got in early"
      intro="Real investors share what they bought, when, at what price, how long they held and what they learned. Every story is shared with consent and verified with a deal note or demat statement. Past gains are not a promise of future returns."
      emptyTitle="First stories publishing soon"
      emptyText="We only publish verified stories from real investors."
      dark
      videosTitle="Watch: both sides of pre-IPO investing"
      videos={[
        { id: "q-5kaqb2jPM", title: "Everything about investing in shares before IPO" },
        { id: "WBRd28cdkpg", title: "How to buy unlisted shares, and the hidden risks of the pre-IPO craze" },
        { id: "KwwQRPs4iXE", title: "Why you should think twice before buying unlisted stocks" },
      ]}
    />
  );
}
