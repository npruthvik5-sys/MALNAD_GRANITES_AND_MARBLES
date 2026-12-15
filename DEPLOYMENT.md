# Deploying Malnad Granite and Marbles

The included Render Blueprint deploys the storefront and API together as one service. Product data uses PostgreSQL; image uploads use Supabase Storage.

## 1. Push the project to GitHub

1. Create an empty **private** repository on GitHub. Do not initialize it with a README or other files.
2. From this project directory, run:

   ```sh
   git init
   git branch -M main
   git add .
   git status --short
   ```

3. Confirm local `.env` files, dependencies, and temporary files are not staged. Then commit and push:

   ```sh
   git commit -m "Prepare Malnad Granite for deployment"
   git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
   git push -u origin main
   ```

The root `.gitignore` excludes local environment files and generated files. Never commit passwords or Supabase keys.

## 2. Prepare Supabase

1. Create a Supabase project and a private Storage bucket for product images.
2. In the Supabase SQL Editor, run `lib/db/migrations/0000_initial_schema.sql`, then `lib/db/migrations/0001_add_tile_printing_category.sql`.
3. Copy the PostgreSQL connection string, project URL, and service-role key. Keep the service-role key private.

## 3. Deploy on Render

1. In Render, choose **New → Blueprint**, select the GitHub repository, and apply `render.yaml`.
2. Set the prompted values:
   - `ADMIN_PASSWORD`: a strong, unique admin password.
   - `DATABASE_URL`: the Supabase PostgreSQL connection string.
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`: the Supabase project credentials.
   - `PRIVATE_OBJECT_DIR`: the name of the private Storage bucket from step 2.
3. Wait for the build and deploy to finish. Render provides the public URL; the storefront and `/api` routes share it.

Render supplies `PORT`, `RENDER_EXTERNAL_URL`, and a generated `SESSION_SECRET`. The API refuses mock-database mode in production and checks that the database tables exist. Do not commit `.env` files, passwords, or service-role keys.

## Local API setup

Copy `artifacts/api-server/.env.example` to `artifacts/api-server/.env`, set `ADMIN_PASSWORD` and `SESSION_SECRET`, then run `pnpm --filter @workspace/api-server dev` for mock data. For persistent local data, set `USE_MOCK_DB=false`, provide `DATABASE_URL` and `PORT=4000`, then run `pnpm --filter @workspace/api-server start`.
