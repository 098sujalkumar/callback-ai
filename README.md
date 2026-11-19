# CallBackAI — AI Missed-Call & Lead Recovery SaaS

A lean ($0–$50/mo) multi-tenant SaaS built for landing **$497–$797/mo USD clients** (US Dental Clinics, Med-Spas, HVAC, Plumbing, and Roofing businesses).

## Features
- **High-Converting Landing Page + Missed-Call ROI Calculator** (`/`)
- **Personalized Live Interactive Demo** (`/demo?biz=Austin+Smile+Dental&niche=dental`) — send any US prospect a custom 30-second interactive demo with $0 telephony cost.
- **Multi-Tenant Client Dashboard** (`/dashboard`) — KPI metrics, live 2-way SMS recovery inbox, manual human takeover, missed-call webhook simulator, and Twilio webhook setup.
- **USD Outreach & Pitch Kit** (`/outreach`) — auto-generates personalized demo URLs, cold emails, 45-second Loom scripts, and follow-ups.
- **Production Twilio Voice & SMS Webhooks** (`/api/webhooks/twilio/voice` & `/api/webhooks/twilio/sms`) with HMAC signature verification, Gemini 2.5 Flash / OpenAI `gpt-4o-mini` support, and a built-in zero-API-key simulator fallback.
- **30-Day USD Client Acquisition Playbook** (`docs/PLAYBOOK.md`)

## Quick Start

```bash
npm install
npm run db:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Run Tests & Build

```bash
npm run test
npm run lint
npm run build
```
