"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [url, setUrl] = useState("");
  const [companyName, setCompanyName] = useState("");

  useEffect(() => {
    const prefill = sessionStorage.getItem("prefill");
    if (prefill) {
      const { url: u, name: n } = JSON.parse(prefill);
      if (u) setUrl(u);
      if (n) setCompanyName(n);
      sessionStorage.removeItem("prefill");
    }
  }, []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: url.trim(), companyName: companyName.trim() }),
      });

      if (!res.ok) throw new Error("Research failed");
      const report = await res.json();
      sessionStorage.setItem("report", JSON.stringify(report));
      router.push("/report");
    } catch {
      setError("Something went wrong. Check your API keys and try again.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[100dvh] bg-gray-950 flex items-center justify-center px-4">
      <div className="w-full max-w-xl">
        <div className="mb-10 text-center">
          <h1 className="text-2xl sm:text-4xl font-bold text-white mb-3">
            Growth Research Tool
          </h1>
          <p className="text-gray-400 text-base sm:text-lg">
            Enter a company URL to generate a full research report.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-gray-400 text-sm font-medium">Company URL *</label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="e.g. https://stripe.com"
              className="w-full bg-gray-900 text-white border border-gray-700 rounded-xl px-5 py-4 text-lg placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
              disabled={loading}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-gray-400 text-sm font-medium">Company Name <span className="text-gray-600">(optional — improves accuracy)</span></label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. G2 Entertainment Management"
              className="w-full bg-gray-900 text-white border border-gray-700 rounded-xl px-5 py-4 text-lg placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
              disabled={loading}
            />
          </div>
          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl px-5 py-4 text-lg transition mt-1"
          >
            {loading ? "Researching..." : "Generate Report"}
          </button>
          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        </form>

        <p className="text-center text-gray-600 text-sm mt-8">
          Powered by SerpAPI · BuiltWith · Gemini AI
        </p>
      </div>
    </main>
  );
}
