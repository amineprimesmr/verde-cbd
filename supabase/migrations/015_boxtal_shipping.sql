-- Expédition par Boxtal : commande d'expédition, bordereau et suivi automatique.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS boxtal_order_id TEXT UNIQUE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_offer_code TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS label_url TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_status TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_updated_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ;
