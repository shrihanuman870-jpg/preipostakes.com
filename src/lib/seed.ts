import type { Company } from "./types";

/**
 * Demo data shown only when Supabase is not connected yet.
 * Prices are deliberately empty: the team enters real indicative prices in the admin panel.
 */
type SeedRow = [slug: string, name: string, short: string, sector: string, group: string, tagline: string, color: string];

const rows: SeedRow[] = [
  ["oravel-stays-oyo", "Oravel Stays Limited (OYO)", "OYO", "Hospitality tech", "Consumer", "Global hotel and homes platform across 35+ countries", "#C8102E"],
  ["zepto", "Kiranakart Technologies (Zepto)", "Z", "Quick commerce", "Consumer", "10-minute grocery and essentials delivery", "#4B1C7A"],
  ["api-holdings-pharmeasy", "API Holdings (PharmEasy)", "API", "Healthcare", "Consumer", "Online pharmacy, diagnostics and B2B medicine supply", "#0F7A6C"],
  ["sunday-proptech", "Sunday Proptech", "SP", "Hospitality assets", "Consumer", "Hospitality real-estate platform in the OYO ecosystem", "#6B4F2A"],
  ["metropolitan-stock-exchange", "Metropolitan Stock Exchange (MSE)", "MSE", "Capital markets", "Finance", "SEBI-recognised stock exchange", "#B23A1E"],
  ["national-e-repository-nerl", "National E-Repository (NeRL)", "NeRL", "Agri-fintech", "Finance", "Electronic warehouse receipts for commodities", "#8E2433"],
  ["motilal-oswal-home-finance", "Motilal Oswal Home Finance", "MO", "Housing finance", "Finance", "Affordable home loans across India", "#7A5A00"],
  ["icl-fincorp", "ICL Fincorp", "ICL", "NBFC", "Finance", "Gold loans and MSME lending", "#B5121B"],
  ["ticker-limited", "Ticker Limited", "TK", "Market data", "Finance", "Financial data, analytics and terminals", "#1D3557"],
  ["india-gold-metaverse", "India Gold Metaverse (IGM)", "IGM", "Digital gold", "Finance", "Digital and physical gold ecosystem", "#9C7A1E"],
  ["hindustan-power-exchange", "Hindustan Power Exchange (HPX)", "HPX", "Power exchange", "Energy", "CERC-licensed electricity trading exchange", "#1E4E8C"],
  ["apollo-green-energy", "Apollo Green Energy", "AG", "Renewables", "Energy", "EPC and green hydrogen projects", "#2E7D32"],
  ["onix-renewable", "Onix Renewable", "ORL", "Solar & wind", "Energy", "Solar and wind EPC and manufacturing", "#00796B"],
  ["matrix-gas-renewables", "Matrix Gas & Renewables", "MX", "Gas & hydrogen", "Energy", "LNG, city gas and green hydrogen", "#0D47A1"],
  ["gfcl-ev-products", "GFCL EV Products", "GFCL", "EV materials", "Energy", "Battery chemicals for electric vehicles (INOXGFL group)", "#1565C0"],
  ["polymatech-electronics", "Polymatech Electronics", "PE", "Semiconductors", "Defence & tech", "Opto-semiconductor chip manufacturing", "#B8325A"],
  ["63sats-cybertech", "63SATS Cybertech", "63", "Cybersecurity", "Defence & tech", "Cyber defence for enterprises and government", "#24508A"],
  ["garuda-aerospace", "Garuda Aerospace", "GA", "Drones", "Defence & tech", "Agri and defence drone maker", "#1F3B6E"],
  ["goodluck-defence-aerospace", "Goodluck Defence & Aerospace", "GD", "Defence forgings", "Defence & tech", "Forgings and components for defence", "#3E3E3E"],
  ["krasny-defence", "Krasny Defence Technologies", "KD", "Naval defence", "Defence & tech", "Ship refit and naval systems support", "#9B1C1C"],
  ["gamma-rotors", "Gamma Rotors", "GR", "UAV systems", "Defence & tech", "High-altitude drones and UAV systems", "#0E5E6F"],
];

export const seedCompanies: Company[] = rows.map(([slug, name, short, sector, group, tagline, color], i) => ({
  id: slug,
  slug,
  name,
  short_name: short,
  sector,
  sector_group: group,
  tagline,
  about: null,
  business_model: null,
  indicative_price: null,
  price_updated_at: null,
  min_lot: null,
  valuation_text: null,
  ipo_status: null,
  isin: slug === "oravel-stays-oyo" ? "INE561T01021" : null,
  logo_url: null,
  brand_color: color,
  is_featured: i === 0,
  upvotes: 0,
}));
