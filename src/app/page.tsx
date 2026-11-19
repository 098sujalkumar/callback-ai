import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  MessageSquareText,
  PhoneMissed,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { RoiCalculator } from "@/components/RoiCalculator";

export default function HomePage() {
  return (
    <div className="pb-24">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-indigo-50/70 via-white to-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-xs">
              <Zap className="h-3.5 w-3.5 fill-indigo-600 text-indigo-600" />
              Built for US Dental Clinics, Med-Spas, HVAC, Plumbing & Roofing
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
              Stop Losing{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-emerald-600 bg-clip-text text-transparent">
                $6,000+/Month
              </span>{" "}
              to Missed Phone Calls
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-600 sm:text-xl">
              85% of callers who hit voicemail call your competitor next. CallBackAI texts missed callers back in{" "}
              <strong className="text-slate-900">under 5 seconds</strong>, answers their questions with AI, and books them
              straight onto your calendar — 24/7.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/demo?biz=Austin+Smile+Dental&niche=dental"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 sm:w-auto"
              >
                Try 30-Second Interactive Demo
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-800 transition hover:bg-slate-50 sm:w-auto"
              >
                View Live Client Dashboard
              </Link>
            </div>
            <p className="mt-4 text-xs font-medium text-slate-500">
              No setup headaches • Works with your existing business number • 14-day risk-free pilot
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            How CallBackAI Recovers Revenue Automatically
          </h2>
          <p className="mt-2 text-slate-600">Zero missed leads, even when your front desk is busy or closed.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Call Goes Unanswered",
              desc: "Your front desk is with a patient or your crew is on a job. CallBackAI detects the missed or busy call instantly.",
              icon: PhoneMissed,
              color: "text-rose-600 bg-rose-50",
            },
            {
              step: "02",
              title: "AI Texts Back in < 5 Seconds",
              desc: "Before they dial your competitor, they get a warm, branded SMS that answers pricing/insurance FAQs and qualifies urgency.",
              icon: MessageSquareText,
              color: "text-indigo-600 bg-indigo-50",
            },
            {
              step: "03",
              title: "Appointment Booked & Tracked",
              desc: "AI locks in an open calendar slot, notifies your team immediately, and logs every recovered dollar in your dashboard.",
              icon: CalendarCheck2,
              color: "text-emerald-600 bg-emerald-50",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:shadow-md"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold tracking-widest text-slate-400">STEP {item.step}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ROI Calculator */}
      <RoiCalculator />

      {/* USD Pricing */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Simple USD Pricing That Pays for Itself With 1 Customer
          </h2>
          <p className="mt-2 text-slate-600">
            Start with a 14-day risk-free pilot. Keep going only if we book you real appointments.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
            <div className="text-sm font-semibold text-indigo-600">Starter Recovery</div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-slate-900">$497</span>
              <span className="text-sm text-slate-500">/ month</span>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Everything a single-location clinic or service business needs to capture every missed call.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {[
                "Dedicated US local Twilio SMS/Voice number",
                "Instant <5s missed-call text-back (24/7)",
                "2-way AI qualification trained on your FAQs & services",
                "Direct calendar booking + owner SMS alerts",
                "Live recovered revenue dashboard",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/demo"
              className="mt-8 block w-full rounded-xl border border-indigo-600 py-3 text-center text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
            >
              Start 14-Day Free Pilot
            </Link>
          </div>

          <div className="relative rounded-3xl border-2 border-indigo-600 bg-slate-900 p-8 text-white shadow-xl">
            <div className="absolute -top-3.5 right-6 rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-slate-950">
              MOST POPULAR
            </div>
            <div className="text-sm font-semibold text-indigo-300">Growth + AI Voice</div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-white">$797</span>
              <span className="text-sm text-slate-400">/ month</span>
            </div>
            <p className="mt-2 text-sm text-slate-300">
              For busy practices & multi-truck home service teams wanting full voice + SMS lead capture.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-200">
              {[
                "Everything in Starter Recovery",
                "24/7 AI Voice Receptionist fallback + instant SMS follow-up",
                "Automated 24h & 72h follow-up for unbooked leads",
                "CRM sync (HubSpot, GoHighLevel, ServiceTitan, Cal.com)",
                "Google Review request sent automatically after completed jobs",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/outreach"
              className="mt-8 block w-full rounded-xl bg-indigo-500 py-3 text-center text-sm font-semibold text-white transition hover:bg-indigo-400"
            >
              Generate Personalized Client Pitch
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
