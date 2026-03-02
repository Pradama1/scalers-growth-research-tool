"use client";

import { useState } from "react";
import { ResearchReport } from "@/types/research";

interface OutreachResult {
  coldEmail: { subject: string; body: string };
  linkedinDm: { body: string };
  whatsappMessage: { body: string };
  talkingPoints: string[];
}

const GOALS = [
  "Sell marketing/growth services",
  "Book a discovery call",
  "Pitch a partnership",
  "Sell SaaS / software",
  "Offer recruiting / staffing",
  "Pitch PR / media services",
];

export default function OutreachGenerator({ report }: { report: ResearchReport }) {
  const [goal, setGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OutreachResult | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"email" | "linkedin" | "whatsapp" | "call">("email");

  async function generate() {
    if (!goal) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report, goal }),
      });
      const data = await res.json();
      setResult(data);
      setActiveTab("email");
    } catch {
      setError("Failed to generate outreach. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <section className="bg-gray-900 rounded-xl p-6 mt-4">
      <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">
        Cold Outreach Generator
      </h2>
      <p className="text-gray-500 text-sm mb-5">
        AI writes personalized outreach for {report.company} based on all research intel.
      </p>

      {/* Goal selector */}
      <div className="flex flex-col gap-3 mb-4">
        <label className="text-gray-300 text-sm font-medium">What&apos;s your outreach goal?</label>
        <div className="flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <button
              key={g}
              onClick={() => setGoal(g)}
              className={`px-4 py-2 rounded-lg text-sm border transition ${
                goal === g
                  ? "bg-blue-600 border-blue-500 text-white"
                  : "bg-gray-800 border-gray-700 text-gray-300 hover:border-gray-500"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={GOALS.includes(goal) ? "" : goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Or type a custom goal..."
          className="bg-gray-800 text-white border border-gray-700 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-blue-500 transition w-full max-w-md"
        />
      </div>

      <button
        onClick={generate}
        disabled={!goal || loading}
        className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl transition"
      >
        {loading ? "Writing outreach..." : "Generate Outreach ✦"}
      </button>
      {error && <p className="text-red-400 text-sm mt-3">{error}</p>}

      {result && (
        <div className="mt-6 flex flex-col gap-4">
          {/* Tabs */}
          <div className="flex gap-1 border-b border-gray-800 overflow-x-auto scrollbar-none -mx-1 px-1">
            {(["email", "linkedin", "whatsapp", "call"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-3 min-h-[44px] text-sm font-medium whitespace-nowrap transition border-b-2 -mb-px shrink-0 ${
                  activeTab === tab
                    ? "border-blue-500 text-white"
                    : "border-transparent text-gray-500 hover:text-gray-300"
                }`}
              >
                {tab === "call" ? "Call Prep" : tab === "linkedin" ? "LinkedIn" : tab === "whatsapp" ? "WhatsApp" : "Cold Email"}
              </button>
            ))}
          </div>

          {/* Email */}
          {activeTab === "email" && (
            <div className="flex flex-col gap-3">
              <div className="bg-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-400 text-xs uppercase tracking-widest">Subject</span>
                  <button onClick={() => copy(result.coldEmail.subject, "subject")} className="text-gray-500 hover:text-white text-xs transition">
                    {copied === "subject" ? "Copied!" : "Copy"}
                  </button>
                </div>
                <p className="text-white font-medium">{result.coldEmail.subject}</p>
              </div>
              <div className="bg-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-400 text-xs uppercase tracking-widest">Body</span>
                  <button onClick={() => copy(result.coldEmail.body, "emailBody")} className="text-gray-500 hover:text-white text-xs transition">
                    {copied === "emailBody" ? "Copied!" : "Copy"}
                  </button>
                </div>
                <p className="text-gray-200 text-sm whitespace-pre-line leading-relaxed">{result.coldEmail.body}</p>
              </div>
            </div>
          )}

          {/* LinkedIn */}
          {activeTab === "linkedin" && (
            <div className="bg-gray-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-xs uppercase tracking-widest">LinkedIn DM</span>
                <button onClick={() => copy(result.linkedinDm.body, "linkedin")} className="text-gray-500 hover:text-white text-xs transition">
                  {copied === "linkedin" ? "Copied!" : "Copy"}
                </button>
              </div>
              <p className="text-gray-200 text-sm whitespace-pre-line leading-relaxed">{result.linkedinDm.body}</p>
            </div>
          )}

          {/* WhatsApp */}
          {activeTab === "whatsapp" && (
            <div className="bg-gray-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-xs uppercase tracking-widest">WhatsApp</span>
                <button onClick={() => copy(result.whatsappMessage.body, "whatsapp")} className="text-gray-500 hover:text-white text-xs transition">
                  {copied === "whatsapp" ? "Copied!" : "Copy"}
                </button>
              </div>
              <p className="text-gray-200 text-sm whitespace-pre-line leading-relaxed">{result.whatsappMessage.body}</p>
            </div>
          )}

          {/* Call prep */}
          {activeTab === "call" && (
            <div className="bg-gray-800 rounded-xl p-4">
              <p className="text-gray-400 text-xs uppercase tracking-widest mb-3">Key talking points</p>
              <ul className="flex flex-col gap-3">
                {result.talkingPoints.map((p, i) => (
                  <li key={i} className="flex gap-3 text-sm text-gray-200">
                    <span className="text-purple-400 font-bold">{i + 1}.</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            onClick={() => { setResult(null); setGoal(""); }}
            className="text-gray-600 hover:text-gray-400 text-sm transition w-fit"
          >
            ← Start over
          </button>
        </div>
      )}
    </section>
  );
}
