export type Plan = "free" | "pro" | "elite";
export type Role = "member" | "admin" | "editor" | "sales";

export type Company = {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  sector: string;
  sector_group: string;
  tagline: string;
  about: string | null;
  business_model: string | null;
  indicative_price: number | null;
  price_updated_at: string | null;
  min_lot: number | null;
  valuation_text: string | null;
  ipo_status: string | null;
  isin: string | null;
  logo_url: string | null;
  brand_color: string;
  is_featured: boolean;
  upvotes?: number;
};

export type CompanyPerson = { name: string; role: string };

export type CompanyProfile = {
  founded: string | null;
  headquarters: string | null;
  website: string | null;
  key_metrics: { label: string; value: string; note?: string }[];
  strengths: string[];
  risks: string[];
  profile_sources: { name: string; url: string }[];
  profile_updated_at: string | null;
};

export type AlertSeverity = "positive" | "info" | "warning" | "critical";

export type CompanyAlert = {
  id: string;
  company_id: string | null;
  kind: string;
  severity: AlertSeverity;
  title: string;
  body: string | null;
  alert_date: string;
  source_name: string | null;
  source_url: string | null;
  is_auto?: boolean;
  company?: { slug: string; name: string; short_name: string; logo_url: string | null; brand_color: string } | null;
};
export type PricePoint = { price: number; recorded_on: string };

export type PostType = "news" | "insight" | "story" | "case_study";

export type PostCard = {
  id: string;
  type: PostType;
  slug: string;
  title: string;
  summary: string;
  source_url: string | null;
  source_name: string | null;
  company_id: string | null;
  is_premium: boolean;
  published_at: string;
  cover_url: string | null;
  highlight: string | null;
};

export type Post = PostCard & { body: string | null };

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  plan: Plan;
  plan_expires_at: string | null;
  role: Role;
};

export type Enquiry = {
  id: string;
  side: "buy" | "sell";
  quantity: number;
  status: string;
  created_at: string;
  companies: { name: string; slug: string } | null;
};
