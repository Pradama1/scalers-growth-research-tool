"use client";

import { useState } from "react";
import { FinancialQuestion, FinancialPlan, ResearchReport } from "@/types/research";

export default function FinancialModel({ report }: { report: ResearchReport }) {
  const [budget, setBudget] = useState("");
  const [step, setStep] = useState<"idle" | "loading-questions" | "questions" | "loading-plan" | "plan">("idle");
  const [questions, setQuestions] = useState<FinancialQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [plan, setPlan] = useState<FinancialPlan | null>(null);
  const [error, setError] = useState("");

  // JotForm state
  const [jotformUrl, setJotformUrl] = useState("");
  const [jotformLoading, setJotformLoading] = useState(false);
  const [jotformError, setJotformError] = useState("");
  const [jotformImported, setJotformImported] = useState(false);
  const [inputMode, setInputMode] = useState<"jotform" | "manual">("jotform");

  async function importFromJotform() {
    if (!jotformUrl.trim()) return;
    setJotformLoading(true);
    setJotformError("");
    try {
      const res = await fetch("/api/jotform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionUrl: jotformUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed");

      // Pre-fill answers from JotForm fields
      const imported: Record<string, string> = {};
      for (const [label, value] of Object.entries(data.fields)) {
        imported[label] = String(value);
      }
      setAnswers(imported);
      setJotformImported(true);
      setJotformError("");
    } catch (e) {
      setJotformError(e instanceof Error ? e.message : "Failed to import");
    } finally {
      setJotformLoading(false);
    }
  }

  async function fetchQuestions() {
    if (!budget || isNaN(Number(budget))) return;
    setStep("loading-questions");
    setError("");
    try {
      const res = await fetch("/api/financial-model?step=questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budget: Number(budget),
          company: report.company,
          overview: report.overview,
        }),
      });
      const data = await res.json();
      setQuestions(data.questions);
      setStep("questions");
    } catch {
      setError("Failed to load questions. Try again.");
      setStep("idle");
    }
  }

  async function fetchPlan() {
    setStep("loading-plan");
    setError("");
    try {
      const res = await fetch("/api/financial-model?step=plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budget: Number(budget),
          company: report.company,
          overview: report.overview,
          answers,
        }),
      });
      const data = await res.json();
      setPlan(data);
      setStep("plan");
    } catch {
      setError("Failed to generate plan. Try again.");
      setStep("questions");
    }
  }

  function exportPlanCSV() {
    if (!plan) return;
    const rows = [
      ["SCALERS GROWTH — AD FINANCIAL MODEL"],
      ["Company", report.company],
      ["Total Budget", `$${plan.totalBudget}`],
      ["Summary", plan.summary],
      [],
      ["CHANNEL BREAKDOWN"],
      ["Channel", "Budget", "% of Total", "Expected Results", "Ad Types", "Rationale"],
      ...plan.channels.map((c) => [
        c.name, `$${c.budget}`, `${c.percentage}%`, c.expectedResults, c.adTypes.join(", "), c.rationale,
      ]),
      [],
      ["TIMELINE"],
      [plan.timeline],
      [],
      ["CREATIVE RECOMMENDATIONS"],
      ...plan.creativeRecommendations.map((r) => [r]),
      [],
      ["WARNINGS"],
      ...plan.warnings.map((w) => [w]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.company}-ad-plan.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const allAnswered = questions.length > 0
    ? questions.every((q) => answers[q.id]?.trim())
    : Object.keys(answers).length > 0;

  return (
    <section className="bg-gray-900 rounded-xl p-6 mt-4">
      <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">
        Financial Model & Ad Strategy
      </h2>
      <p className="text-gray-500 text-sm mb-5">
        Import client answers from JotForm or fill in manually, then we&apos;ll build a custom ad plan.
      </p>

      {/* Step 1: Budget + data source */}
      {(step === "idle" || step === "loading-questions") && (
        <div className="flex flex-col gap-5">

          {/* Budget */}
          <div className="flex flex-col gap-1">
            <label className="text-gray-300 text-sm font-medium">Total Budget</label>
            <div className="relative w-44">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">$</span>
              <input
                type="number"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="3000"
                className="bg-gray-800 text-white border border-gray-700 rounded-xl pl-8 pr-4 py-3 text-lg w-full focus:outline-none focus:border-blue-500 transition"
              />
            </div>
          </div>

          {/* Mode toggle */}
          <div className="flex gap-2">
            <button
              onClick={() => setInputMode("jotform")}
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition ${
                inputMode === "jotform"
                  ? "bg-blue-600 border-blue-500 text-white"
                  : "bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500"
              }`}
            >
              Import from JotForm
            </button>
            <button
              onClick={() => setInputMode("manual")}
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition ${
                inputMode === "manual"
                  ? "bg-blue-600 border-blue-500 text-white"
                  : "bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500"
              }`}
            >
              Enter Manually
            </button>
          </div>

          {/* JotForm import */}
          {inputMode === "jotform" && (
            <div className="flex flex-col gap-3">
              <label className="text-gray-300 text-sm font-medium">
                Paste the JotForm submission link or ID
              </label>
              <div className="flex gap-2 flex-wrap">
                <input
                  type="text"
                  value={jotformUrl}
                  onChange={(e) => setJotformUrl(e.target.value)}
                  placeholder="https://www.jotform.com/submission/123456789"
                  className="bg-gray-800 text-white border border-gray-700 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-blue-500 transition flex-1 min-w-0"
                />
                <button
                  onClick={importFromJotform}
                  disabled={!jotformUrl.trim() || jotformLoading}
                  className="bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white text-sm font-medium px-5 py-3 rounded-xl transition"
                >
                  {jotformLoading ? "Importing..." : "Import"}
                </button>
              </div>
              {jotformError && <p className="text-red-400 text-sm">{jotformError}</p>}

              {jotformImported && (
                <div className="bg-green-900/20 border border-green-700/30 rounded-xl p-4">
                  <p className="text-green-400 text-sm font-medium mb-3">
                    ✓ Imported {Object.keys(answers).length} answers from JotForm
                  </p>
                  <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                    {Object.entries(answers).map(([label, value]) => (
                      <div key={label} className="flex flex-col gap-1">
                        <label className="text-gray-400 text-xs">{label}</label>
                        <input
                          type="text"
                          value={value}
                          onChange={(e) => setAnswers((a) => ({ ...a, [label]: e.target.value }))}
                          className="bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 text-base focus:outline-none focus:border-blue-500 transition"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!jotformImported && (
                <p className="text-gray-600 text-xs">
                  Don&apos;t have the API key set up yet?{" "}
                  <button onClick={() => setInputMode("manual")} className="text-blue-400 hover:underline">
                    Enter manually instead
                  </button>
                </p>
              )}
            </div>
          )}

          {/* Manual entry */}
          {inputMode === "manual" && (
            <div className="flex flex-col gap-3">
              <p className="text-gray-400 text-sm">Click below to load the AI question set, or skip straight to the plan.</p>
            </div>
          )}

          <div className="flex gap-3 flex-wrap">
            <button
              onClick={fetchQuestions}
              disabled={!budget || step === "loading-questions"}
              className="bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl transition"
            >
              {step === "loading-questions" ? "Loading..." : "Load AI Questions →"}
            </button>
            {(jotformImported || inputMode === "manual") && budget && (
              <button
                onClick={fetchPlan}
                disabled={!budget}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-xl transition"
              >
                Skip to Plan →
              </button>
            )}
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
        </div>
      )}

      {/* Step 2: AI Questions */}
      {step === "questions" && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-green-400 text-sm font-medium">
              Budget: ${Number(budget).toLocaleString()}
            </p>
            {jotformImported && (
              <span className="text-xs bg-green-900/30 text-green-400 border border-green-700/30 px-3 py-1 rounded-full">
                JotForm data pre-filled
              </span>
            )}
          </div>
          {questions.map((q) => (
            <div key={q.id} className="flex flex-col gap-2">
              <label className="text-gray-200 text-sm font-medium">{q.question}</label>
              {q.type === "select" && q.options ? (
                <div className="flex flex-wrap gap-2">
                  {q.options.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                      className={`px-4 py-2 rounded-lg text-sm border transition ${
                        answers[q.id] === opt
                          ? "bg-blue-600 border-blue-500 text-white"
                          : "bg-gray-800 border-gray-700 text-gray-300 hover:border-gray-500"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type={q.type === "number" ? "number" : "text"}
                  value={answers[q.id] ?? ""}
                  onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                  placeholder={q.type === "number" ? "e.g. 500" : "Your answer..."}
                  className="bg-gray-800 text-white border border-gray-700 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-blue-500 transition w-full max-w-md"
                />
              )}
            </div>
          ))}
          <button
            onClick={fetchPlan}
            disabled={!allAnswered}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl transition w-fit mt-2"
          >
            Generate Ad Plan →
          </button>
          {error && <p className="text-red-400 text-sm">{error}</p>}
        </div>
      )}

      {/* Loading plan */}
      {step === "loading-plan" && (
        <p className="text-gray-400 text-sm animate-pulse">Building your ad plan...</p>
      )}

      {/* Step 3: Plan output */}
      {step === "plan" && plan && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-white font-semibold text-lg">
                ${plan.totalBudget.toLocaleString()} Ad Strategy for {report.company}
              </p>
              <p className="text-gray-400 text-sm mt-1">{plan.summary}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => { setStep("questions"); setPlan(null); }}
                className="bg-gray-800 hover:bg-gray-700 text-white text-sm px-4 py-2 rounded-lg transition"
              >
                Redo
              </button>
              <button
                onClick={exportPlanCSV}
                className="bg-green-600 hover:bg-green-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
              >
                Export CSV
              </button>
            </div>
          </div>

          {/* Channels */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Channel Breakdown</h3>
            {plan.channels.map((c, i) => (
              <div key={i} className="bg-gray-800 rounded-xl p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-white font-semibold">{c.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-green-400 font-bold text-lg">${c.budget.toLocaleString()}</span>
                    <span className="text-gray-500 text-sm">({c.percentage}%)</span>
                  </div>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${c.percentage}%` }} />
                </div>
                <p className="text-gray-400 text-sm">{c.rationale}</p>
                <p className="text-green-300 text-sm font-medium">{c.expectedResults}</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {c.adTypes.map((t, j) => (
                    <span key={j} className="bg-gray-700 text-gray-300 text-xs px-2 py-1 rounded-full">{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Timeline */}
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">Timeline</h3>
            <p className="text-gray-300 text-sm whitespace-pre-line">{plan.timeline}</p>
          </div>

          {/* Creative recs */}
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">Creative Recommendations</h3>
            <ul className="flex flex-col gap-2">
              {plan.creativeRecommendations.map((r, i) => (
                <li key={i} className="text-gray-300 text-sm flex gap-2">
                  <span className="text-blue-400">✦</span> {r}
                </li>
              ))}
            </ul>
          </div>

          {/* Warnings */}
          {plan.warnings.length > 0 && (
            <div className="bg-yellow-900/20 border border-yellow-700/30 rounded-xl p-4">
              <h3 className="text-xs font-semibold text-yellow-400 uppercase tracking-widest mb-2">Things to Watch</h3>
              <ul className="flex flex-col gap-1">
                {plan.warnings.map((w, i) => (
                  <li key={i} className="text-yellow-200 text-sm flex gap-2">
                    <span>⚠</span> {w}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
