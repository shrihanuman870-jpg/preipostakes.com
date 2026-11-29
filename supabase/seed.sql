-- Starter list of companies (no prices yet). Run after schema.sql.
insert into public.companies (slug, name, short_name, sector, sector_group, tagline, brand_color, is_featured, isin) values
  ('oravel-stays-oyo', 'Oravel Stays Limited (OYO)', 'OYO', 'Hospitality tech', 'Consumer', 'Global hotel and homes platform across 35+ countries', '#C8102E', true, 'INE561T01021'),
  ('zepto', 'Kiranakart Technologies (Zepto)', 'Z', 'Quick commerce', 'Consumer', '10-minute grocery and essentials delivery', '#4B1C7A', false, null),
  ('api-holdings-pharmeasy', 'API Holdings (PharmEasy)', 'API', 'Healthcare', 'Consumer', 'Online pharmacy, diagnostics and B2B medicine supply', '#0F7A6C', false, null),
  ('sunday-proptech', 'Sunday Proptech', 'SP', 'Hospitality assets', 'Consumer', 'Hospitality real-estate platform in the OYO ecosystem', '#6B4F2A', false, null),
  ('metropolitan-stock-exchange', 'Metropolitan Stock Exchange (MSE)', 'MSE', 'Capital markets', 'Finance', 'SEBI-recognised stock exchange', '#B23A1E', false, null),
  ('national-e-repository-nerl', 'National E-Repository (NeRL)', 'NeRL', 'Agri-fintech', 'Finance', 'Electronic warehouse receipts for commodities', '#8E2433', false, null),
  ('motilal-oswal-home-finance', 'Motilal Oswal Home Finance', 'MO', 'Housing finance', 'Finance', 'Affordable home loans across India', '#7A5A00', false, null),
  ('icl-fincorp', 'ICL Fincorp', 'ICL', 'NBFC', 'Finance', 'Gold loans and MSME lending', '#B5121B', false, null),
  ('ticker-limited', 'Ticker Limited', 'TK', 'Market data', 'Finance', 'Financial data, analytics and terminals', '#1D3557', false, null),
  ('india-gold-metaverse', 'India Gold Metaverse (IGM)', 'IGM', 'Digital gold', 'Finance', 'Digital and physical gold ecosystem', '#9C7A1E', false, null),
  ('hindustan-power-exchange', 'Hindustan Power Exchange (HPX)', 'HPX', 'Power exchange', 'Energy', 'CERC-licensed electricity trading exchange', '#1E4E8C', false, null),
  ('apollo-green-energy', 'Apollo Green Energy', 'AG', 'Renewables', 'Energy', 'EPC and green hydrogen projects', '#2E7D32', false, null),
  ('onix-renewable', 'Onix Renewable', 'ORL', 'Solar & wind', 'Energy', 'Solar and wind EPC and manufacturing', '#00796B', false, null),
  ('matrix-gas-renewables', 'Matrix Gas & Renewables', 'MX', 'Gas & hydrogen', 'Energy', 'LNG, city gas and green hydrogen', '#0D47A1', false, null),
  ('gfcl-ev-products', 'GFCL EV Products', 'GFCL', 'EV materials', 'Energy', 'Battery chemicals for electric vehicles (INOXGFL group)', '#1565C0', false, null),
  ('polymatech-electronics', 'Polymatech Electronics', 'PE', 'Semiconductors', 'Defence & tech', 'Opto-semiconductor chip manufacturing', '#B8325A', false, null),
  ('63sats-cybertech', '63SATS Cybertech', '63', 'Cybersecurity', 'Defence & tech', 'Cyber defence for enterprises and government', '#24508A', false, null),
  ('garuda-aerospace', 'Garuda Aerospace', 'GA', 'Drones', 'Defence & tech', 'Agri and defence drone maker', '#1F3B6E', false, null),
  ('goodluck-defence-aerospace', 'Goodluck Defence & Aerospace', 'GD', 'Defence forgings', 'Defence & tech', 'Forgings and components for defence', '#3E3E3E', false, null),
  ('krasny-defence', 'Krasny Defence Technologies', 'KD', 'Naval defence', 'Defence & tech', 'Ship refit and naval systems support', '#9B1C1C', false, null),
  ('gamma-rotors', 'Gamma Rotors', 'GR', 'UAV systems', 'Defence & tech', 'High-altitude drones and UAV systems', '#0E5E6F', false, null)
on conflict (slug) do nothing;
