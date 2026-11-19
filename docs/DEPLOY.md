# Deploy CallBackAI to Vercel + Supabase ($0/month)

Your codebase is configured for **PostgreSQL (Supabase Free Tier)** and **Vercel (Free Hobby Tier)**. Follow these 3 quick steps to go live in ~5 minutes:

---

## Step 1: Create Your Free Supabase PostgreSQL Database (2 mins)

1. Go to [supabase.com](https://supabase.com) → **New Project** (free tier).
2. Once created, click **Connect** (top bar) → **ORMs → Prisma**.
3. Copy the two connection strings:
   - `DATABASE_URL` (Transaction pooler, port `6543`, ends with `?pgbouncer=true`)
   - `DIRECT_URL` (Session / Direct connection, port `5432`)
4. Paste both into `/Users/sujalkumar/Projects/callback-ai/.env` and push + seed your live database tables:
   ```bash
   cd /Users/sujalkumar/Projects/callback-ai
   npm run db:deploy
   ```

---

## Step 2: Deploy Live to Vercel (2 mins)

### Option A — Direct Terminal Deploy (Fastest)
```bash
cd /Users/sujalkumar/Projects/callback-ai
npx vercel login
npx vercel --prod
```
During setup or in the **Vercel Project Dashboard → Settings → Environment Variables**, add:
- `DATABASE_URL` — your Supabase pooler URL (port `6543`)
- `DIRECT_URL` — your Supabase direct URL (port `5432`)
- `ADMIN_PASSCODE` — any strong passcode (locks `/dashboard` & `/outreach` while keeping `/`, `/demo`, and Twilio webhooks public!)
- `GEMINI_API_KEY` *(optional)* — free key from [aistudio.google.com](https://aistudio.google.com) for live Gemini 2.5 Flash replies
- `NEXT_PUBLIC_APP_URL` — your live `https://<project>.vercel.app` URL

Then trigger one redeploy (`npx vercel --prod`) so all env vars are baked in.

### Option B — Deploy via GitHub
1. Create an empty repository on GitHub (e.g., `callback-ai`).
2. Push this already-initialized Git repo:
   ```bash
   cd /Users/sujalkumar/Projects/callback-ai
   git remote add origin https://github.com/<YOUR_USERNAME>/callback-ai.git
   git branch -M main
   git push -u origin main
   ```
3. Go to [vercel.com/new](https://vercel.com/new) → Import `callback-ai` → add the Environment Variables above → click **Deploy**.

---

## Step 3: Verify Production Live

1. Check health & DB connection:
   `https://<your-app>.vercel.app/api/health`
   → Expect `{ "ok": true, "dbConnected": true, "businessCount": 2 }`
2. Test your personalized prospect sales weapon:
   `https://<your-app>.vercel.app/demo?biz=Miami+Smile+Dental&niche=dental`
3. Log into your protected dashboard at:
   `https://<your-app>.vercel.app/dashboard`
   → Copy your live HTTPS Twilio Webhook URLs under **AI Settings & Twilio Webhooks**!
