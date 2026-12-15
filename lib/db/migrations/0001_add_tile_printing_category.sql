INSERT INTO public.categories (name, description)
VALUES ('Tile Printing', 'Custom printed tiles with distinctive designs.')
ON CONFLICT (name) DO NOTHING;
