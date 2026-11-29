import type { Metadata } from "next";
import { ContentIndex } from "@/components/content-pages";

export const metadata: Metadata = { title: "Insights", description: "Research notes, IPO pipeline trackers and sector explainers on unlisted companies." };

export default function InsightsPage() {
  return (
    <ContentIndex
      types={["insight"]}
      eyebrow="Research"
      title="Insights"
      intro="Weekly notes on the unlisted market, the IPO pipeline and sector explainers. Facts and analysis to help you understand a company; not buy or sell recommendations."
      emptyTitle="Insights coming soon"
      emptyText="The first research notes are being written."
      videosTitle="Watch: understanding valuations"
      videos={[
        { id: "5pEAZH2-2pY", title: "Unlisted shares: valuations, pricing ambiguity and risks" },
        { id: "Ryl6FZDxIgs", title: "IPO grey market premium: smart signal or investor trap?" },
        { id: "dZ2f5bv1JpY", title: "How to read an RHP: the 5 sections that actually matter" },
      ]}
    />
  );
}
