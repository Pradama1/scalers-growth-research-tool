"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LeadBusiness, SocialScore, RevenueRange, LeadMode, Contact } from "@/types/research";

const CATEGORIES = [
  "restaurants", "retail stores", "hair salons", "gyms & fitness studios",
  "dentists", "medical clinics", "plumbers", "electricians", "law firms",
  "real estate agents", "auto repair", "cleaning services", "photographers",
  "accountants", "landscaping", "construction", "hotels", "spas",
  "clothing boutiques", "car dealerships", "insurance agencies",
];

const HIGH_PROFILE_INDUSTRIES = [
  "luxury real estate", "private equity", "healthcare", "hospitality",
  "manufacturing", "logistics", "finance & wealth management", "legal services",
  "technology", "construction & development", "entertainment", "automotive",
  "retail chains", "food & beverage brands", "education",
];

const REVENUE_OPTIONS: { value: RevenueRange; label: string }[] = [
  { value: "any",        label: "Any Revenue" },
  { value: "under100k",  label: "Under $100K" },
  { value: "100k-500k",  label: "$100K – $500K" },
  { value: "500k-2m",    label: "$500K – $2M" },
  { value: "2m-10m",     label: "$2M – $10M" },
  { value: "10m+",       label: "$10M+" },
];

const SCORE_CONFIG: Record<SocialScore, { label: string; color: string; bg: string; dot: string }> = {
  none:   { label: "No Social",     color: "text-red-400",    bg: "bg-red-900/20 border-red-700/30",    dot: "bg-red-400"    },
  low:    { label: "Low Social",    color: "text-yellow-400", bg: "bg-yellow-900/20 border-yellow-700/30", dot: "bg-yellow-400" },
  active: { label: "Active Social", color: "text-green-400",  bg: "bg-green-900/20 border-green-700/30", dot: "bg-green-400"  },
};

function LeadCard({ lead, onResearch }: { lead: LeadBusiness; onResearch: (b: LeadBusiness) => void }) {
  const cfg = SCORE_CONFIG[lead.socialScore];
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [emailPattern, setEmailPattern] = useState("");
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsLoaded, setContactsLoaded] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  async function findContacts() {
    const domain = lead.website || lead.name;
    if (!domain) return;
    setContactsLoading(true);
    try {
      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain }),
      });
      const data = await res.json();
      setContacts(data.contacts ?? []);
      setEmailPattern(data.emailPattern ?? "");
      setContactsLoaded(true);
    } catch { /* silent */ } finally {
      setContactsLoading(false);
    }
  }

  function copyEmail(email: string) {
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(null), 2000);
  }

  return (
    <div className={`bg-gray-900 rounded-xl p-4 flex flex-col gap-4 ${lead.isHighProfile ? "border border-purple-800/40" : ""}`}>
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex-1 min-w-0">
          {/* Name + badges */}
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            {lead.isHighProfile && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-purple-900/40 text-purple-400 border border-purple-700/30">✦ High Profile</span>
            )}
            <h3 className="text-white font-semibold">{lead.name}</h3>
            <span className={`text-xs px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.color} flex items-center gap-1`}>
              <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
              {cfg.label}
            </span>
            {lead.rating && (
              <span className="text-yellow-400 text-xs">★ {lead.rating}
                {lead.reviewCount && ` (${lead.reviewCount})`}
              </span>
            )}
          </div>

          <p className="text-gray-400 text-sm">{lead.address}</p>
          {lead.phone && <p className="text-gray-500 text-sm">{lead.phone}</p>}
          {lead.snippet && <p className="text-gray-500 text-xs mt-1 line-clamp-2">{lead.snippet}</p>}

          <div className="flex flex-wrap gap-2 mt-2">
            {lead.estimatedRevenue && (
              <span className="bg-green-900/20 border border-green-800/30 text-green-400 text-xs px-2 py-1 rounded-full">
                💰 Est. {lead.estimatedRevenue}/yr
              </span>
            )}
            {lead.category && (
              <span className="bg-gray-800 text-gray-400 text-xs px-2 py-1 rounded-full">{lead.category}</span>
            )}
          </div>

          <div className="flex gap-2 mt-2 flex-wrap">
            {[
              { label: "FB",  active: lead.socialDetails.facebook },
              { label: "IG",  active: lead.socialDetails.instagram },
              { label: "LI",  active: lead.socialDetails.linkedin },
              { label: "TW",  active: lead.socialDetails.twitter },
              { label: "Ads", active: lead.socialDetails.runningAds },
            ].map((p) => (
              <span key={p.label}
                className={`text-xs px-2 py-0.5 rounded-full ${p.active ? "bg-green-900/30 text-green-400" : "bg-gray-800 text-gray-600"}`}>
                {p.label}
              </span>
            ))}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 shrink-0 flex-wrap">
          {lead.website && (
            <a href={lead.website.startsWith("http") ? lead.website : `https://${lead.website}`}
              target="_blank" rel="noopener noreferrer"
              className="bg-gray-800 hover:bg-gray-700 text-white text-xs font-medium px-3 py-2 rounded-lg transition">
              Website
            </a>
          )}
          {lead.mapsUrl && (
            <a href={lead.mapsUrl} target="_blank" rel="noopener noreferrer"
              className="bg-gray-800 hover:bg-gray-700 text-white text-xs font-medium px-3 py-2 rounded-lg transition">
              Maps
            </a>
          )}
          {!contactsLoaded && (
            <button
              onClick={findContacts}
              disabled={contactsLoading}
              className="bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-xs font-semibold px-3 py-2 rounded-lg transition"
            >
              {contactsLoading ? "Finding..." : "Find Contacts"}
            </button>
          )}
          <button onClick={() => onResearch(lead)}
            className={`text-white text-xs font-semibold px-3 py-2 rounded-lg transition ${lead.isHighProfile ? "bg-purple-600 hover:bg-purple-500" : "bg-blue-600 hover:bg-blue-500"}`}>
            Research →
          </button>
        </div>
      </div>

      {/* Contacts panel */}
      {contactsLoaded && (
        <div className="border-t border-gray-800 pt-3 flex flex-col gap-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-gray-400 text-xs font-semibold uppercase tracking-widest">
              {contacts.length > 0 ? `${contacts.length} Contact${contacts.length !== 1 ? "s" : ""} Found` : "No contacts found"}
            </p>
            {emailPattern && (
              <span className="text-blue-400 text-xs font-mono bg-gray-800 px-2 py-0.5 rounded">
                pattern: {emailPattern}
              </span>
            )}
          </div>
          {contacts.map((c, j) => (
            <div key={j} className="bg-gray-800 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-gray-400 font-bold text-sm shrink-0">
                {c.name?.[0]?.toUpperCase() ?? "?"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-white text-xs font-semibold">{c.name}</span>
                  {c.title && <span className="text-gray-400 text-xs">· {c.title}</span>}
                  <span className={`text-xs px-1.5 py-0.5 rounded ${c.source === "apollo" ? "bg-purple-900/40 text-purple-400" : "bg-orange-900/30 text-orange-400"}`}>
                    {c.source === "apollo" ? "Apollo" : "Hunter"}
                  </span>
                </div>
                {c.email && (
                  <button onClick={() => copyEmail(c.email)} className="text-blue-400 text-xs hover:underline mt-0.5">
                    {copiedEmail === c.email ? "✓ Copied!" : c.email}
                  </button>
                )}
              </div>
              <div className="flex gap-2 shrink-0">
                {c.email && (
                  <button onClick={() => copyEmail(c.email)}
                    className="bg-gray-700 hover:bg-gray-600 text-white text-xs px-2 py-1.5 rounded-lg transition">
                    {copiedEmail === c.email ? "✓" : "Copy"}
                  </button>
                )}
                {c.linkedin && (
                  <a href={c.linkedin.startsWith("http") ? c.linkedin : `https://${c.linkedin}`}
                    target="_blank" rel="noopener noreferrer"
                    className="bg-blue-700 hover:bg-blue-600 text-white text-xs px-2 py-1.5 rounded-lg transition">
                    LI
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function LeadsPage() {
  const [location, setLocation]         = useState("");
  const [category, setCategory]         = useState("");
  const [mode, setMode]                 = useState<LeadMode>("local");
  const [revenueRange, setRevenueRange] = useState<RevenueRange>("any");
  const [loading, setLoading]           = useState(false);
  const [leads, setLeads]               = useState<LeadBusiness[] | null>(null);
  const [error, setError]               = useState("");
  const [socialFilter, setSocialFilter] = useState<SocialScore | "all">("all");
  const [revFilter, setRevFilter]       = useState<RevenueRange>("any");
  const router = useRouter();

  async function search() {
    if (!location.trim()) return;
    setLoading(true);
    setError("");
    setLeads(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location: location.trim(), category: category.trim(), mode, revenueRange }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Search failed");
      setLeads(data.leads);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }

  function researchCompany(business: LeadBusiness) {
    sessionStorage.setItem("prefill", JSON.stringify({
      url: business.website || business.name,
      name: business.name,
    }));
    router.push("/");
  }

  function exportCSV() {
    if (!leads) return;
    const rows = [
      ["Name","Address","Phone","Website","Rating","Reviews","Est. Revenue","Category",
       "Social Score","Facebook","Instagram","LinkedIn","Twitter","Running Ads","High Profile","Notes"],
      ...filteredLeads.map((l) => [
        l.name, l.address, l.phone, l.website, l.rating, l.reviewCount,
        l.estimatedRevenue, l.category, l.socialScore,
        l.socialDetails.facebook, l.socialDetails.instagram,
        l.socialDetails.linkedin, l.socialDetails.twitter, l.socialDetails.runningAds,
        l.isHighProfile, l.snippet,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leads-${location.replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredLeads = (leads ?? []).filter((l) => {
    const matchSocial = socialFilter === "all" || l.socialScore === socialFilter;
    const matchRev    = revFilter === "any" || l.revenueRange === revFilter;
    return matchSocial && matchRev;
  });

  const counts = leads ? {
    none:   leads.filter((l) => l.socialScore === "none").length,
    low:    leads.filter((l) => l.socialScore === "low").length,
    active: leads.filter((l) => l.socialScore === "active").length,
  } : null;

  return (
    <main className="min-h-[100dvh] bg-gray-950 text-white px-4 py-10">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">Lead Finder</h1>
          <p className="text-gray-400">
            Find active businesses by location and identify which ones need marketing.
          </p>
        </div>

        {/* Mode toggle */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setMode("local")}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold border transition ${
              mode === "local"
                ? "bg-blue-600 border-blue-500 text-white"
                : "bg-gray-900 border-gray-700 text-gray-400 hover:text-white"
            }`}
          >
            Local Search
          </button>
          <button
            onClick={() => setMode("highprofile")}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold border transition ${
              mode === "highprofile"
                ? "bg-purple-600 border-purple-500 text-white"
                : "bg-gray-900 border-gray-700 text-gray-400 hover:text-white"
            }`}
          >
            ✦ High Profile Leads
          </button>
        </div>

        {/* Mode description */}
        {mode === "highprofile" && (
          <div className="bg-purple-900/20 border border-purple-700/30 rounded-xl p-4 mb-6">
            <p className="text-purple-300 text-sm font-medium mb-1">High Profile Lead Mode</p>
            <p className="text-purple-400/70 text-sm">
              Searches the web for established, revenue-generating businesses in your chosen industry
              that lack a strong digital marketing presence — your highest-value potential clients.
            </p>
          </div>
        )}

        {/* Search form */}
        <div className="bg-gray-900 rounded-xl p-6 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">

            {/* Location */}
            <div className="flex flex-col gap-1">
              <label className="text-gray-400 text-xs font-medium uppercase tracking-widest">
                City, State or Zip Code *
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && search()}
                placeholder="e.g. Miami, FL  or  Los Angeles  or  90210"
                className="bg-gray-800 text-white border border-gray-700 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            {/* Category / Industry */}
            <div className="flex flex-col gap-1">
              <label className="text-gray-400 text-xs font-medium uppercase tracking-widest">
                {mode === "highprofile" ? "Industry *" : "Business Category"}
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={mode === "highprofile" ? "e.g. luxury real estate" : "e.g. restaurants (optional)"}
                list="categories"
                className="bg-gray-800 text-white border border-gray-700 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-blue-500 transition"
              />
              <datalist id="categories">
                {(mode === "highprofile" ? HIGH_PROFILE_INDUSTRIES : CATEGORIES).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            {/* Revenue Range dropdown */}
            <div className="flex flex-col gap-1">
              <label className="text-gray-400 text-xs font-medium uppercase tracking-widest">
                Estimated Yearly Revenue
              </label>
              <div className="relative">
                <select
                  value={revenueRange}
                  onChange={(e) => setRevenueRange(e.target.value as RevenueRange)}
                  className="w-full appearance-none bg-gray-800 text-white border border-gray-700 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-blue-500 transition pr-10 cursor-pointer"
                >
                  {REVENUE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">▾</span>
              </div>
              <p className="text-gray-600 text-xs">Estimated from Google review count</p>
            </div>
          </div>

          <button
            onClick={search}
            disabled={!location.trim() || loading || (mode === "highprofile" && !category.trim())}
            className={`font-semibold px-8 py-3 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed text-white ${
              mode === "highprofile" ? "bg-purple-600 hover:bg-purple-500" : "bg-blue-600 hover:bg-blue-500"
            }`}
          >
            {loading ? "Searching & analyzing..." : mode === "highprofile" ? "Find High Profile Leads ✦" : "Find Leads"}
          </button>

          {error && <p className="text-red-400 text-sm mt-3">{error}</p>}

          {loading && (
            <p className="text-gray-500 text-sm mt-3 animate-pulse">
              {mode === "highprofile"
                ? "Scouring the web for high-profile leads → checking social presence..."
                : "Finding businesses → checking Facebook, Instagram, LinkedIn, Twitter..."}
            </p>
          )}
        </div>

        {/* Results */}
        {leads && (
          <div className="flex flex-col gap-4">

            {/* Filters row */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex flex-wrap gap-2">
                {/* Social filter */}
                <button
                  onClick={() => setSocialFilter("all")}
                  className={`px-3 py-2.5 min-h-[44px] rounded-lg text-sm font-medium border transition ${socialFilter === "all" ? "bg-gray-700 border-gray-600 text-white" : "bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-600"}`}
                >
                  All ({leads.length})
                </button>
                {(["none","low","active"] as SocialScore[]).map((s) => (
                  <button key={s} onClick={() => setSocialFilter(s)}
                    className={`px-3 py-2.5 min-h-[44px] rounded-lg text-sm font-medium border transition ${socialFilter === s ? `${SCORE_CONFIG[s].bg} ${SCORE_CONFIG[s].color}` : "bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-600"}`}>
                    <span className={`inline-block w-2 h-2 rounded-full mr-1.5 ${SCORE_CONFIG[s].dot}`} />
                    {SCORE_CONFIG[s].label} ({counts?.[s] ?? 0})
                  </button>
                ))}

                {/* Revenue filter */}
                <div className="relative">
                  <select
                    value={revFilter}
                    onChange={(e) => setRevFilter(e.target.value as RevenueRange)}
                    className="appearance-none bg-gray-800 text-gray-300 border border-gray-700 rounded-lg px-3 py-2.5 min-h-[44px] text-base focus:outline-none focus:border-blue-500 transition pr-7 cursor-pointer"
                  >
                    {REVENUE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.value === "any" ? "All Revenue" : o.label}
                      </option>
                    ))}
                  </select>
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none text-xs">▾</span>
                </div>
              </div>

              <button onClick={exportCSV}
                className="bg-gray-800 hover:bg-gray-700 text-white text-sm font-medium px-4 py-2.5 min-h-[44px] rounded-lg transition">
                Export CSV
              </button>
            </div>

            {/* Lead cards */}
            <div className="flex flex-col gap-3">
              {filteredLeads.map((lead, i) => (
                <LeadCard key={i} lead={lead} onResearch={researchCompany} />
              ))}
            </div>

            {filteredLeads.length === 0 && (
              <p className="text-gray-500 text-center py-8">No leads match these filters.</p>
            )}

            <p className="text-gray-700 text-xs text-center mt-2">
              Revenue estimates based on Google review count · Social presence checked via live web search
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
