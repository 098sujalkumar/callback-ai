"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Calculator, DollarSign, PhoneMissed, TrendingUp } from "lucide-react";
import {
  NICHE_PRESETS,
  calculateMissedCallRoi,
  type NicheKey,
} from "@/lib/niche-presets";

export function RoiCalculator() {
  const router = useRouter();
  const [niche, setNiche] = useState<NicheKey>("dental");
  const [businessName, setBusinessName] = useState("Austin Smile Dental");
  const [missedPerWeek, setMissedPerWeek] = useState(12);
  const [avgJobValue, setAvgJobValue] = useState(NICHE_PRESETS.dental.avgJobValueUsd);

  const roi = calculateMissedCallRoi({
    missedCallsPerWeek: missedPerWeek,
    avgJobValueUsd: avgJobValue,
    monthlyPlanPriceUsd: 497,
  });

  function handleNicheChange(next: NicheKey) {
    setNiche(next);
    setAvgJobValue(NICHE_PRESETS[next].avgJobValueUsd);
    setBusinessName(NICHE_PRESETS[next].sampleBusinessName);
  }

  function launchCustomDemo(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams({
      biz: businessName.trim() || NICHE_PRESETS[niche].sampleBusinessName,
      niche,
      value: String(avgJobValue),
    });
    router.push(`/demo?${params.toString()}`);
  }

  return (
    <section id="calculator" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 sm:p-10">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Calculator className="h-3.5 w-3.5" />
              Interactive Missed-Call ROI Calculator
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How much revenue are missed calls costing your business?
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(NICHE_PRESETS) as NicheKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleNicheChange(key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  niche === key
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {NICHE_PRESETS[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-6">
            <div>
              <div className="mb-2 flex items-center justify-between text-sm font-medium text-slate-700">
                <span className="flex items-center gap-2">
                  <PhoneMissed className="h-4 w-4 text-rose-500" />
                  Missed calls per week
                </span>
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 font-bold text-slate-900">
                  {missedPerWeek} calls/wk
                </span>
              </div>
              <input
                type="range"
                min={3}
                max={60}
                value={missedPerWeek}
                onChange={(e) => setMissedPerWeek(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
              />
              <p className="mt-1 text-xs text-slate-500">
                Average US clinic/service business misses 10–25 calls/week during peak hours & after 5 PM.
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-sm font-medium text-slate-700">
                <span className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-emerald-600" />
                  Average customer / job value (USD)
                </span>
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 font-bold text-slate-900">
                  ${avgJobValue.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={150}
                max={5000}
                step={50}
                value={avgJobValue}
                onChange={(e) => setAvgJobValue(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
              />
            </div>

            <form onSubmit={launchCustomDemo} className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-indigo-800">
                Test it with your own business name
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g., Miami Bright Dental"
                  className="flex-1 rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  Launch Custom Demo
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-slate-900 p-6 text-white sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Conservative 35% SMS Recovery Estimate
              </p>
              <div className="mt-3 text-4xl font-extrabold tracking-tight text-emerald-400 sm:text-5xl">
                +${roi.monthlyRecoveredRevenueUsd.toLocaleString()}
                <span className="text-lg font-medium text-slate-400"> / mo</span>
              </div>
              <p className="mt-2 text-sm text-slate-300">
                That&apos;s <strong className="text-white">${roi.annualRecoveredRevenueUsd.toLocaleString()}/year</strong>{" "}
                recovered from roughly <strong className="text-white">{roi.estimatedRecoveredLeads} booked customers/month</strong>{" "}
                ({roi.missedCallsPerMonth} missed calls/mo).
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-800 pt-6">
              <div className="rounded-xl bg-slate-800/80 p-3.5">
                <div className="text-xs text-slate-400">CallBackAI Starter Plan</div>
                <div className="mt-1 text-xl font-bold text-white">$497/mo</div>
              </div>
              <div className="rounded-xl bg-emerald-500/15 p-3.5 ring-1 ring-emerald-500/30">
                <div className="flex items-center gap-1 text-xs text-emerald-300">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Estimated ROI
                </div>
                <div className="mt-1 text-xl font-bold text-emerald-400">{roi.roiMultiple}x Return</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
