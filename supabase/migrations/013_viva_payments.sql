-- Paiement par Viva.com (Smart Checkout) : code de la commande de paiement Viva.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS viva_order_code TEXT UNIQUE;
