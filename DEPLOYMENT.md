# Deploying Malnad Granite and Marbles

The storefront and API deploy separately: the frontend is a static Vercel project, and the API runs as a Render web service. Product data uses PostgreSQL; image uploads use Supabase Storage. Vercel proxies `/api/*` requests to Render so browser requests stay on the frontend origin and admin session cookies work without cross-site cookies.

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

## 3. Deploy the API on Render

1. In Render, choose **New → Blueprint**, select the GitHub repository, and apply `render.yaml`.
2. Set the prompted values:
   - `ADMIN_PASSWORD`: a strong, unique admin password.
   - `DATABASE_URL`: use Supabase's **Session pooler** connection string (port `5432`), not the direct database host. In Supabase, open **Project Settings → Database → Connection string → Session pooler** and copy the URI. The direct host can resolve to an IPv6 address that this Render service cannot reach. URL-encode special characters in the database password.
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`: the Supabase project credentials.
   - `PRIVATE_OBJECT_DIR`: the name of the private Storage bucket from step 2.
3. Wait for the build and deploy to finish. Copy the API's public URL from Render.

Render supplies `PORT` and a generated `SESSION_SECRET`. The API refuses mock-database mode in production and checks that the database tables exist. Do not commit `.env` files, passwords, or service-role keys.

## 4. Deploy the frontend on Vercel

1. Import the same GitHub repository into Vercel and select `artifacts/malnad-granite` as the project's root directory.
2. Its `vercel.json` builds only the frontend and rewrites `/api/*` to `https://malnad-granite-api.onrender.com/api/*`.
3. If Render gives the API a different URL, update the destination in `vercel.json` to that exact URL, then push the change and redeploy Vercel.
4. After Vercel deploys, copy its production URL and set `FRONTEND_URL` in the Render service's Environment settings to that exact origin (for example, `https://your-store.vercel.app`). If Render asks for this value before the frontend exists, enter a temporary value and replace it with the Vercel URL afterward. Save to restart the API.

The browser continues using relative `/api/*` URLs; Vercel forwards them to Render. Keep `ADMIN_PASSWORD`, `DATABASE_URL`, `SESSION_SECRET`, and Supabase credentials in Render's environment settings. The frontend does not need those secrets.

## Local API setup

Copy `artifacts/api-server/.env.example` to `artifacts/api-server/.env`, set `ADMIN_PASSWORD` and `SESSION_SECRET`, then run `pnpm --filter @workspace/api-server dev` for mock data. For persistent local data, set `USE_MOCK_DB=false`, provide `DATABASE_URL` and `PORT=4000`, then run `pnpm --filter @workspace/api-server start`.
