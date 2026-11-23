-- Paiement par Stripe Checkout : identifiant de la session Stripe (cs_…).
ALTER TABLE orders ADD COLUMN IF NOT EXISTS stripe_session_id TEXT UNIQUE;
