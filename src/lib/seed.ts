import type { Company } from "./types";

/**
 * Starter list of companies (demo data before Supabase, and the source for supabase/UPDATE_2_content.sql).
 * Prices are indicative off-market dealer quotes gathered from public dealer listings in Nov 2026
 * (mainly UnlistedZone; others noted in UPDATE_2_content.sql). The team should keep them updated from the admin panel.
 */
type SeedRow = {
  slug: string;
  name: string;
  short: string;
  sector: string;
  group: string;
  tagline: string;
  color: string;
  price: number | null;
  domain?: string;
  status?: string;
  lot?: number;
};

export const PRICE_DATE = "2026-11-28";

export const seedRows: SeedRow[] = [
  { slug: "oravel-stays-oyo", name: "Oravel Stays Limited (OYO)", short: "OYO", sector: "Hospitality tech", group: "Consumer", tagline: "Global hotel and homes platform across 35+ countries", color: "#C8102E", price: 19.5, domain: "oyorooms.com", lot: 2000 },
  { slug: "zepto", name: "Kiranakart Technologies (Zepto)", short: "Z", sector: "Quick commerce", group: "Consumer", tagline: "10-minute grocery and essentials delivery", color: "#4B1C7A", price: 27.5, domain: "zeptonow.com", lot: 1000 },
  { slug: "api-holdings-pharmeasy", name: "API Holdings (PharmEasy)", short: "API", sector: "Healthcare", group: "Consumer", tagline: "Online pharmacy, diagnostics and B2B medicine supply", color: "#0F7A6C", price: 6.6, domain: "pharmeasy.in", lot: 3790 },
  { slug: "sunday-proptech", name: "Sunday Proptech", short: "SP", sector: "Hospitality assets", group: "Consumer", tagline: "Hotel-asset platform in the OYO ecosystem", color: "#6B4F2A", price: 8.7, lot: 1000 },
  { slug: "metropolitan-stock-exchange", name: "Metropolitan Stock Exchange (MSE)", short: "MSE", sector: "Capital markets", group: "Finance", tagline: "SEBI-recognised stock exchange, relaunching in 2026", color: "#B23A1E", price: 6.45, domain: "msei.in", lot: 10000 },
  { slug: "national-e-repository-nerl", name: "National E-Repository (NeRL)", short: "NeRL", sector: "Agri-fintech", group: "Finance", tagline: "Electronic warehouse receipts for commodities", color: "#8E2433", price: 45.5, domain: "nerlindia.com", lot: 1000 },
  { slug: "motilal-oswal-home-finance", name: "Motilal Oswal Home Finance", short: "MO", sector: "Housing finance", group: "Finance", tagline: "Affordable home loans across India", color: "#7A5A00", price: 9.25, domain: "motilaloswalhf.com", lot: 5000 },
  { slug: "icl-fincorp", name: "ICL Fincorp", short: "ICL", sector: "NBFC", group: "Finance", tagline: "Gold loans and MSME lending", color: "#B5121B", price: 24, domain: "iclfincorp.com", lot: 1000 },
  { slug: "ticker-limited", name: "Ticker Limited", short: "TK", sector: "Market data", group: "Finance", tagline: "Financial data, analytics and terminals", color: "#1D3557", price: 27.75, lot: 1000 },
  { slug: "india-gold-metaverse", name: "India Gold Metaverse (IGM)", short: "IGM", sector: "Digital gold", group: "Finance", tagline: "Digital and physical gold ecosystem", color: "#9C7A1E", price: 25.5 },
  { slug: "hindustan-power-exchange", name: "Hindustan Power Exchange (HPX)", short: "HPX", sector: "Power exchange", group: "Energy", tagline: "CERC-licensed electricity trading exchange", color: "#1E4E8C", price: 22.75, domain: "hpxindia.com", lot: 1000 },
  { slug: "apollo-green-energy", name: "Apollo Green Energy", short: "AG", sector: "Renewables", group: "Energy", tagline: "EPC and green hydrogen projects", color: "#2E7D32", price: 60 },
  { slug: "onix-renewable", name: "Onix Renewable", short: "ORL", sector: "Solar & wind", group: "Energy", tagline: "Solar and wind EPC and manufacturing", color: "#00796B", price: 43 },
  { slug: "matrix-gas-renewables", name: "Matrix Gas & Renewables", short: "MX", sector: "Gas & hydrogen", group: "Energy", tagline: "LNG, city gas and green hydrogen", color: "#0D47A1", price: 3.75, domain: "matrixgas.in", lot: 5000, status: "Under insolvency (CIRP)" },
  { slug: "gfcl-ev-products", name: "GFCL EV Products", short: "GFCL", sector: "EV materials", group: "Energy", tagline: "Battery chemicals for electric vehicles (INOXGFL group)", color: "#1565C0", price: 38.5 },
  { slug: "polymatech-electronics", name: "Polymatech Electronics", short: "PE", sector: "Semiconductors", group: "Defence & tech", tagline: "Opto-semiconductor chip manufacturing", color: "#B8325A", price: 37.5 },
  { slug: "63sats-cybertech", name: "63SATS Cybertech", short: "63", sector: "Cybersecurity", group: "Defence & tech", tagline: "Cyber defence for enterprises and government", color: "#24508A", price: 26.5, domain: "63sats.com" },
  { slug: "garuda-aerospace", name: "Garuda Aerospace", short: "GA", sector: "Drones", group: "Defence & tech", tagline: "Agri and defence drone maker", color: "#1F3B6E", price: 432, domain: "garudaaerospace.com", status: "SEBI approval received", lot: 100 },
  { slug: "goodluck-defence-aerospace", name: "Goodluck Defence & Aerospace", short: "GD", sector: "Defence forgings", group: "Defence & tech", tagline: "Forgings and components for defence", color: "#3E3E3E", price: null, status: "Merger into Goodluck India proposed" },
  { slug: "krasny-defence", name: "Krasny Defence Technologies", short: "KD", sector: "Naval defence", group: "Defence & tech", tagline: "Ship refit and naval systems support", color: "#9B1C1C", price: 112, lot: 1000 },
  { slug: "gamma-rotors", name: "Gamma Rotors", short: "GR", sector: "UAV systems", group: "Defence & tech", tagline: "High-altitude drones and UAV systems", color: "#0E5E6F", price: 120 },
];

export const logoFor = (domain?: string) => (domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128` : null);

export const seedCompanies: Company[] = seedRows.map((r, i) => ({
  id: r.slug,
  slug: r.slug,
  name: r.name,
  short_name: r.short,
  sector: r.sector,
  sector_group: r.group,
  tagline: r.tagline,
  about: null,
  business_model: null,
  indicative_price: r.price,
  price_updated_at: r.price ? PRICE_DATE : null,
  min_lot: r.lot ?? null,
  valuation_text: null,
  ipo_status: r.status ?? null,
  isin: r.slug === "oravel-stays-oyo" ? "INE561T01021" : null,
  logo_url: logoFor(r.domain),
  brand_color: r.color,
  is_featured: i === 0,
  upvotes: 0,
}));
