# CallBackAI — 30-Day USD Client Acquisition Playbook ($0–$50/mo Lean Budget)

This playbook walks you from deployed MVP to your **first 3–5 paying US clients ($1,500–$4,000/month USD)** without spending money on ads.

---

## Week 1 (Days 1–5): Deploy & Weaponize Your Demo

1. **Deploy Free to Vercel + Supabase**
   - Push this repo to GitHub and deploy to **Vercel** ($0 Hobby tier).
   - Create a free **Supabase** PostgreSQL project ($0 tier), update `prisma/schema.prisma` provider to `postgresql`, and set `DATABASE_URL` in Vercel.
   - Add a **Gemini API Key** (`GEMINI_API_KEY`) from Google AI Studio (free tier / pennies per 1,000 conversations).
2. **Test Your Sales Demo URL**
   - Open `https://your-domain.vercel.app/demo?biz=Austin+Smile+Dental&niche=dental` and verify the full missed-call → SMS → booking flow on your phone and laptop.

---

## Week 2 (Days 6–10): Build a High-Intent List of 200 US Prospects

Pick **ONE** starting niche (recommended: **US Dental Clinics** in mid-sized US cities like Austin, Tampa, Phoenix, Charlotte, Denver — avoid overcrowded NYC/LA first).

### How to find clinics that are actively losing money right now:
1. Search Google Maps for `"family dentist Austin TX"` or `"emergency HVAC Phoenix AZ"`.
2. Filter for businesses with **3.7★ to 4.6★** and **40–300 reviews** (big enough to afford $497/mo, small enough that the owner reads emails and lacks a 24/7 call center).
3. Sort their Google Reviews by **Lowest** and look for golden buying signals:
   - *"Called 3 times and nobody answered"*
   - *"Left a voicemail and never got a call back"*
   - *"Hard to get an appointment"*
4. Collect in a Google Sheet: `Business Name | Owner/Doctor Name | City | Website | Contact Email | Phone`.

---

## Week 3 (Days 11–20): Personalized Live-Demo Outreach (30/Day)

1. Open your built-in **`/outreach`** page.
2. Enter the prospect's Business Name, Owner Name, and City → generate their **personalized `/demo?biz=...` link** and email copy.
3. For your **top 10 prospects each day**, record a **45-second Loom video** (free Loom tier) clicking **"Simulate Missed Call"** on *their* personalized demo URL so they literally see their own clinic name rescuing a patient.
4. **The Irresistible Offer:**
   > *"14-day risk-free pilot. Zero setup fee. If we don't book you at least 3 new patients/jobs in 14 days, you pay $0. After that, it's $497/month."*
5. Send **Follow-Up #2** 48 hours later and **Follow-Up #3** 4 days later (60% of replies come from follow-ups!).

---

## Week 4 (Days 21–30): Onboard Pilots & Collect USD Payments

### Going Live for a Pilot Client (10-Minute Setup)
1. Buy a **$1.15/mo US local Twilio number** matching the client's area code.
2. Add the client inside `/dashboard` → **Add Client**, enter their hours/services/greeting, and copy the two webhook URLs into Twilio:
   - Voice Status Callback: `POST https://your-domain.vercel.app/api/webhooks/twilio/voice?business=<slug>`
   - Incoming SMS: `POST https://your-domain.vercel.app/api/webhooks/twilio/sms?business=<slug>`
3. Ask the client to enable **Conditional Call Forwarding (Busy / No Answer)** from their office line to the Twilio number — they keep their existing business phone number.
4. **US SMS Compliance (A2P 10DLC):** Register the client's US Business EIN under Twilio Trust Hub A2P 10DLC (~$19–$25 one-time, takes 5–10 business days) so US carriers deliver 99%+ of texts without filtering.

### Collecting USD Payments Easily from India
Use a **Merchant of Record (MoR)** so you don't need a US LLC on day 1 and don't worry about US state sales tax:
- **Polar.sh** / **Lemon Squeezy** / **Paddle**
  - Create two subscription products: **Starter ($497/mo)** and **Growth ($797/mo)** with a **14-day free trial**.
  - Send the checkout link when a pilot signs on.
  - Payouts settle directly to your Indian bank account via Wire/SWIFT/Wise.
- Once you pass **$3,000–$5,000/mo MRR**, optionally form a US LLC (Stripe Atlas / Firstbase) for direct Stripe + Mercury banking.
