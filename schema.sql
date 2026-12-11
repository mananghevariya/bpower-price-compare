-- PostgreSQL Schema for Quick-Commerce Price Comparison Platform (Task 1 & Task 3)

CREATE TABLE platforms (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  base_delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 15.00,
  avg_eta_mins INT NOT NULL DEFAULT 12,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  slug VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  normalized_key VARCHAR(160) NOT NULL,
  brand VARCHAR(80) NOT NULL,
  unit VARCHAR(40) NOT NULL,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE product_prices (
  id BIGSERIAL PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  platform_id VARCHAR(32) NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  mrp NUMERIC(10, 2) NOT NULL CHECK (mrp >= price),
  discount_percent INT NOT NULL DEFAULT 0,
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  delivery_eta_mins INT NOT NULL DEFAULT 12,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, platform_id)
);

CREATE INDEX idx_product_prices_lookup ON product_prices (product_id, in_stock, price);
CREATE INDEX idx_products_normalized ON products (normalized_key);
