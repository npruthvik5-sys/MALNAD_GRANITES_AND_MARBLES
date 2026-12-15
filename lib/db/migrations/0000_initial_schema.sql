BEGIN;

CREATE TABLE IF NOT EXISTS public.categories (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE,
  description text
);

CREATE TABLE IF NOT EXISTS public.products (
  id serial PRIMARY KEY,
  name text NOT NULL,
  description text,
  price numeric(10, 2),
  unit text DEFAULT 'per sq ft',
  category text NOT NULL,
  image_url text,
  in_stock boolean NOT NULL DEFAULT true,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.categories (name)
VALUES ('Granite'), ('Tiles'), ('Bathware'), ('Commodes')
ON CONFLICT (name) DO NOTHING;

COMMIT;
