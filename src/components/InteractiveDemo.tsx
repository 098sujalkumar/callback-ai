"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarCheck2,
  Check,
  Copy,
  DollarSign,
  PhoneMissed,
  RotateCcw,
  Send,
  Sparkles,
  UserCheck,
  Zap,
} from "lucide-react";
import { NICHE_PRESETS, getNichePreset, type NicheKey } from "@/lib/niche-presets";

interface ChatMessage {
  direction: "outbound" | "inbound";
  body: string;
  timestamp: string;
}

interface LeadSnapshot {
  callerName: string | null;
  serviceNeeded: string | null;
  urgency: string;
  status: string;
  bookedSlot: string | null;
  recoveredValueUsd: number;
  provider: string;
}

export function InteractiveDemo() {
  const searchParams = useSearchParams();
  const initialNiche = getNichePreset(searchParams.get("niche")).key;
  const initialBiz =
    searchParams.get("biz")?.trim() || NICHE_PRESETS[initialNiche].sampleBusinessName;
  const initialValue = Number(searchParams.get("value")) || NICHE_PRESETS[initialNiche].avgJobValueUsd;

  const [businessName, setBusinessName] = useState(initialBiz);
  const [niche, setNiche] = useState<NicheKey>(initialNiche);
  const [avgJobValue, setAvgJobValue] = useState(initialValue);

  const [callStage, setCallStage] = useState<"idle" | "ringing" | "missed">("idle");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const [lead, setLead] = useState<LeadSnapshot>({
    callerName: null,
    serviceNeeded: null,
    urgency: "normal",
    status: "waiting",
    bookedSlot: null,
    recoveredValueUsd: 0,
    provider: "simulator",
  });

  const preset = NICHE_PRESETS[niche];

  function nowTime() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function resetDemo(nextNiche?: NicheKey) {
    if (nextNiche) {
      setNiche(nextNiche);
      setBusinessName(NICHE_PRESETS[nextNiche].sampleBusinessName);
      setAvgJobValue(NICHE_PRESETS[nextNiche].avgJobValueUsd);
    }
    setCallStage("idle");
    setMessages([]);
    setInput("");
    setLead({
      callerName: null,
      serviceNeeded: null,
      urgency: "normal",
      status: "waiting",
      bookedSlot: null,
      recoveredValueUsd: 0,
      provider: "simulator",
    });
  }

  async function triggerMissedCall() {
    setCallStage("ringing");
    setMessages([]);
    setLoading(true);
    setLead({
      callerName: null,
      serviceNeeded: null,
      urgency: "normal",
      status: "missed_call",
      bookedSlot: null,
      recoveredValueUsd: 0,
      provider: "simulator",
    });

    await new Promise((r) => setTimeout(r, 900));
    setCallStage("missed");

    try {
      const res = await fetch("/api/demo/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "missed_call",
          businessName: businessName.trim() || preset.sampleBusinessName,
          niche,
          avgJobValueUsd: avgJobValue,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setMessages([
          {
            direction: "outbound",
            body: data.replyText,
            timestamp: nowTime(),
          },
        ]);
        setLead((prev) => ({
          ...prev,
          status: "auto_texted",
          provider: data.provider || "simulator",
        }));
      }
    } finally {
      setLoading(false);
    }
  }

  async function sendCallerMessage(textToSend?: string) {
    const body = (textToSend ?? input).trim();
    if (!body || loading) return;

    const updatedHistory: ChatMessage[] = [
      ...messages,
      { direction: "inbound", body, timestamp: nowTime() },
    ];
    setMessages(updatedHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/demo/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply",
          businessName: businessName.trim() || preset.sampleBusinessName,
          niche,
          avgJobValueUsd: avgJobValue,
          incomingMessage: body,
          history: messages.map((m) => ({ direction: m.direction, body: m.body })),
          currentLead: {
            callerName: lead.callerName,
            serviceNeeded: lead.serviceNeeded,
            urgency: lead.urgency,
            status: lead.status,
          },
        }),
      });

      const data = await res.json();
      if (data.ok && data.decision) {
        const d = data.decision;
        setMessages((prev) => [
          ...prev,
          { direction: "outbound", body: d.replyText, timestamp: nowTime() },
        ]);
        setLead((prev) => ({
          callerName: d.extractedName ?? prev.callerName,
          serviceNeeded: d.extractedService ?? prev.serviceNeeded,
          urgency: d.urgency ?? prev.urgency,
          status: d.nextStatus ?? prev.status,
          bookedSlot: d.bookingConfirmed?.slot ?? prev.bookedSlot,
          recoveredValueUsd:
            d.bookingConfirmed || prev.bookedSlot ? avgJobValue : prev.recoveredValueUsd,
          provider: d.provider ?? prev.provider,
        }));
      }
    } finally {
      setLoading(false);
    }
  }

  function copyShareLink() {
    const params = new URLSearchParams({
      biz: businessName.trim() || preset.sampleBusinessName,
      niche,
      value: String(avgJobValue),
    });
    const url = `${window.location.origin}/demo?${params.toString()}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Customizer Bar */}
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Prospect Business Name
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Industry Preset
              </label>
              <select
                value={niche}
                onChange={(e) => resetDemo(e.target.value as NicheKey)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500"
              >
                {(Object.keys(NICHE_PRESETS) as NicheKey[]).map((key) => (
                  <option key={key} value={key}>
                    {NICHE_PRESETS[key].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Avg Customer Value (USD)
              </label>
              <input
                type="number"
                min={100}
                max={25000}
                step={50}
                value={avgJobValue}
                onChange={(e) => setAvgJobValue(Number(e.target.value) || 500)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyShareLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              {copied ? "Demo Link Copied!" : "Copy Prospect Demo Link"}
            </button>
            <button
              type="button"
              onClick={() => resetDemo()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: iPhone Simulator + Live Recovery Panel */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Phone Simulator */}
        <div className="lg:col-span-6">
          <div className="mx-auto max-w-md overflow-hidden rounded-[2.5rem] border-[10px] border-slate-900 bg-white shadow-2xl">
            {/* Phone Header */}
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div className="mx-auto mb-3 h-1.5 w-20 rounded-full bg-slate-300" />
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-slate-900">{businessName}</div>
                  <div className="text-xs text-slate-500">SMS • AI Receptionist Demo</div>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  Live
                </span>
              </div>
            </div>

            {/* Phone Body */}
            <div className="flex h-[430px] flex-col justify-between bg-slate-50/50 p-4">
              {callStage === "idle" ? (
                <div className="my-auto text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                    <PhoneMissed className="h-8 w-8" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    Step 1: Simulate a Missed Call
                  </h3>
                  <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-slate-600">
                    Pretend you&apos;re a new customer calling <strong>{businessName}</strong> and nobody picks up. Watch
                    CallBackAI rescue the lead in under 5 seconds.
                  </p>
                  <button
                    type="button"
                    onClick={triggerMissedCall}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-rose-600/25 transition hover:bg-rose-700"
                  >
                    <PhoneMissed className="h-4 w-4" />
                    Simulate Missed Call Now
                  </button>
                </div>
              ) : callStage === "ringing" ? (
                <div className="my-auto text-center">
                  <div className="mx-auto mb-3 h-14 w-14 animate-ping rounded-full bg-rose-400/50" />
                  <p className="text-sm font-semibold text-slate-800">
                    Calling {businessName}... No Answer
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Triggering instant AI SMS text-back...</p>
                </div>
              ) : (
                <>
                  <div className="space-y-3 overflow-y-auto pr-1">
                    <div className="mx-auto w-fit rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">
                      Missed Call • Auto-texted in 3.2s
                    </div>
                    {messages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex flex-col ${
                          msg.direction === "inbound" ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                            msg.direction === "inbound"
                              ? "rounded-br-sm bg-indigo-600 text-white"
                              : "rounded-bl-sm border border-slate-200 bg-white text-slate-800"
                          }`}
                        >
                          {msg.body}
                        </div>
                        <span className="mt-1 text-[10px] text-slate-400">
                          {msg.direction === "inbound" ? "Customer" : `${businessName} AI`} • {msg.timestamp}
                        </span>
                      </div>
                    ))}
                    {loading && (
                      <div className="w-fit rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500">
                        AI is typing...
                      </div>
                    )}
                  </div>

                  {/* Quick reply suggestions + input */}
                  <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
                    {messages.length === 1 && (
                      <div className="flex flex-wrap gap-1.5">
                        {preset.sampleCustomerPrompts.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => sendCallerMessage(prompt)}
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-left text-[11px] font-medium text-indigo-800 transition hover:bg-indigo-100"
                          >
                            &ldquo;{prompt}&rdquo;
                          </button>
                        ))}
                      </div>
                    )}
                    {messages.length >= 3 && !lead.bookedSlot && (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            sendCallerMessage(`Option 1 (${preset.availableSlots[0]}) works! My name is Alex Carter.`)
                          }
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          Confirm slot 1 as Alex Carter
                        </button>
                      </div>
                    )}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendCallerMessage();
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Reply as the customer..."
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500"
                      />
                      <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:opacity-40"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Real-Time Owner Dashboard Preview */}
        <div className="space-y-5 lg:col-span-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Live Business Owner View
                </span>
                <h2 className="mt-2 text-xl font-bold text-slate-900">
                  What {businessName} Sees in Real Time
                </h2>
              </div>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold uppercase text-slate-600">
                Engine: {lead.provider}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Zap className="h-3.5 w-3.5 text-indigo-600" />
                  Lead Status
                </div>
                <div className="mt-1.5 text-base font-bold capitalize text-slate-900">
                  {lead.status.replace("_", " ")}
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <DollarSign className="h-3.5 w-3.5" />
                  Recovered Revenue
                </div>
                <div className="mt-1.5 text-base font-bold text-emerald-700">
                  ${lead.recoveredValueUsd.toLocaleString()} USD
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <UserCheck className="h-3.5 w-3.5 text-slate-600" />
                  Caller & Urgency
                </div>
                <div className="mt-1.5 text-sm font-semibold text-slate-900">
                  {lead.callerName ?? "Unidentified yet"}{" "}
                  <span className="ml-1 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] uppercase text-slate-700">
                    {lead.urgency}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <CalendarCheck2 className="h-3.5 w-3.5 text-indigo-600" />
                  Booked Slot
                </div>
                <div className="mt-1.5 text-sm font-semibold text-slate-900">
                  {lead.bookedSlot ?? "Pending confirmation"}
                </div>
              </div>
            </div>

            {lead.serviceNeeded && (
              <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
                <strong>Detected Service Needed:</strong> {lead.serviceNeeded}
              </div>
            )}

            {lead.bookedSlot && (
              <div className="mt-4 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
                <div className="font-bold text-emerald-800">
                  Appointment Confirmed & Synced!
                </div>
                <p className="mt-1 text-xs leading-relaxed">
                  <strong>{lead.callerName}</strong> is booked for <strong>{lead.serviceNeeded}</strong> on{" "}
                  <strong>{lead.bookedSlot}</strong>. Instead of calling a competitor, {businessName} just recovered an
                  estimated <strong>${avgJobValue.toLocaleString()}</strong>.
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white">
            <h3 className="text-sm font-bold text-indigo-300">How to Use This Page to Close $500–$1,000/mo USD Clients</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-slate-300">
              <li>Type any US clinic or home service prospect&apos;s name above and click <strong>Copy Prospect Demo Link</strong>.</li>
              <li>Record a 45-second Loom clicking <em>Simulate Missed Call</em> and booking an appointment under their business name.</li>
              <li>Email them the Loom + personalized link with a <strong>14-day risk-free pilot</strong> offer.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
