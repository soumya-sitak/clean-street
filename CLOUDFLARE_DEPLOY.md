# Deploying Cleen Street on Cloudflare Workers + D1 (Free)

This `cloudflare-deploy` branch converts the Express + local SQLite backend into a Cloudflare Worker (`worker/`) powered by **Hono**, **Cloudflare D1** (SQLite), and optional **Cloudflare R2** (for large image uploads, with automatic D1 fallback if R2 is not bound).

## 1. Create a Free D1 Database in Cloudflare
1. Open Cloudflare Dashboard → **Storage & Databases** → **D1 SQL Database** → **Create**.
2. Name it `clean-street-db` and click **Create**.
3. Copy the **Database ID**, uncomment the `d1_databases` block in `wrangler.jsonc`, and paste your `database_id`.
   *(No manual SQL migration is needed—the Worker automatically creates all tables and seeds the demo Citizen, Cleaner, and Admin accounts on the first request.)*

## 2. Deploy the Worker from GitHub
1. In Cloudflare Dashboard → **Workers & Pages** → **+ Create application** → **From Git repository** → **Continue with GitHub**.
2. Select `soumya-sitak/clean-street` and pick the **`cloudflare-deploy`** branch.
3. Settings:
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Environment variables:**
     - `NODE_VERSION` = `22`
     - `JWT_SECRET` = `<any random secret string>`
4. Click **Deploy**.

## 3. Attach Your Subdomain
In your new `clean-street` Worker → **Domains** tab → **+ Add Domain** → enter `cleenstreet` (creating `https://cleenstreet.soumyasitak.dev`).
