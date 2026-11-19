"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Mail, Send, Video } from "lucide-react";
import { NICHE_PRESETS, type NicheKey } from "@/lib/niche-presets";

export default function OutreachPage() {
  const [businessName, setBusinessName] = useState("BrightSmile Family Dental");
  const [ownerName, setOwnerName] = useState("Dr. Sarah");
  const [city, setCity] = useState("Austin, TX");
  const [niche, setNiche] = useState<NicheKey>("dental");
  const [senderName, setSenderName] = useState("Sujal");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const preset = NICHE_PRESETS[niche];
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://your-app.vercel.app";

  const demoPath = `/demo?${new URLSearchParams({
    biz: businessName.trim() || preset.sampleBusinessName,
    niche,
    value: String(preset.avgJobValueUsd),
  }).toString()}`;
  const fullDemoUrl = `${origin}${demoPath}`;

  const emailSubject = `Quick question about missed calls at ${businessName}`;
  const emailBody = `Hi ${ownerName},

I tried calling ${businessName} in ${city} earlier and noticed it went to voicemail (super common when your team is busy helping customers!).

Since 1 missed ${niche === "dental" ? "new patient" : "job"} is easily worth $${preset.avgJobValueUsd}+, I built a 30-second interactive demo customized specifically for ${businessName} that texts missed callers back in under 5 seconds and books them onto your calendar automatically:

${fullDemoUrl}

Want to test it free on your line for 14 days? No setup fee — if it doesn't book you at least 3 new ${niche === "dental" ? "patients" : "jobs"}, you pay $0.

Best,
${senderName}`;

  const loomScript = `0:00 - "Hey ${ownerName}, quick 45-second video for ${businessName} in ${city}."
0:08 - "I noticed when someone calls while your team is busy, it hits voicemail — and most people just dial the next ${preset.label.toLowerCase()} on Google."
0:18 - [Click 'Simulate Missed Call' on ${fullDemoUrl}] "Watch what happens 3 seconds after a missed call: ${businessName}'s AI texts them right back, answers their questions, and books them straight into an open slot."
0:35 - "I'd love to set this up free for 14 days so you can see real recovered bookings before paying a dime. Reply 'demo' and I'll send the setup link!"`;

  const followUpBody = `Hi ${ownerName} — quick bump in case this got buried.

Did you get a chance to click "Simulate Missed Call" on the custom ${businessName} demo I made?
${fullDemoUrl}

Takes 20 seconds to try — happy to run a free 14-day pilot whenever works best.

Best,
${senderName}`;

  function copy(key: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          <Send className="h-3.5 w-3.5" />
          USD Client Acquisition Engine
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Personalized US Prospect Pitch Generator
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Find a US business on Google Maps, paste their info below, and get a custom live demo URL + cold email +
          45-second Loom script in 10 seconds.
        </p>
      </div>

      {/* Prospect Form */}
      <div className="mb-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">US Business Name</label>
          <input
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Owner / First Name</label>
          <input
            type="text"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">US City / State</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Niche</label>
          <select
            value={niche}
            onChange={(e) => setNiche(e.target.value as NicheKey)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {(Object.keys(NICHE_PRESETS) as NicheKey[]).map((key) => (
              <option key={key} value={key}>
                {NICHE_PRESETS[key].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Your Name</label>
          <input
            type="text"
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Personalized Demo URL Banner */}
      <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-wide text-indigo-700">
            Custom Demo URL for {businessName}
          </div>
          <code className="mt-1 block truncate text-sm font-semibold text-slate-900">{fullDemoUrl}</code>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => copy("url", fullDemoUrl)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-xs hover:bg-slate-50"
          >
            {copiedKey === "url" ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copiedKey === "url" ? "Copied" : "Copy Link"}
          </button>
          <Link
            href={demoPath}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Open Demo
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Generated Scripts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Cold Email */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Mail className="h-4 w-4 text-indigo-600" />
              Cold Email #1 (Highest Reply Rate)
            </div>
            <button
              type="button"
              onClick={() => copy("email1", `Subject: ${emailSubject}\n\n${emailBody}`)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              {copiedKey === "email1" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === "email1" ? "Copied!" : "Copy"}
            </button>
          </div>
          <div className="mb-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
            Subject: {emailSubject}
          </div>
          <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-700">
            {emailBody}
          </pre>
        </div>

        {/* Loom Script + Follow-up */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Video className="h-4 w-4 text-rose-600" />
                45-Second Loom Video Script
              </div>
              <button
                type="button"
                onClick={() => copy("loom", loomScript)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                {copiedKey === "loom" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === "loom" ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-700">
              {loomScript}
            </pre>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="font-bold text-slate-900">48-Hour Follow-Up Email</div>
              <button
                type="button"
                onClick={() => copy("followup", followUpBody)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                {copiedKey === "followup" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === "followup" ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-700">
              {followUpBody}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
