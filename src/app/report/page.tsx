"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ResearchReport, Contact } from "@/types/research";
import FinancialModel from "@/components/research/FinancialModel";
import OutreachGenerator from "@/components/research/OutreachGenerator";

function ContactCard({ contact }: { contact: Contact }) {
  const [copied, setCopied] = useState(false);

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="bg-gray-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
      {/* Avatar */}
      <div className="shrink-0">
        {contact.photoUrl ? (
          <img src={contact.photoUrl} alt={contact.name} className="w-11 h-11 rounded-full object-cover bg-gray-700" />
        ) : (
          <div className="w-11 h-11 rounded-full bg-gray-700 flex items-center justify-center text-gray-400 font-bold text-lg">
            {contact.name?.[0]?.toUpperCase() ?? "?"}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-white font-semibold text-sm">{contact.name}</span>
          {contact.title && (
            <span className="text-gray-400 text-xs">· {contact.title}</span>
          )}
          <span className={`text-xs px-1.5 py-0.5 rounded ${contact.source === "apollo" ? "bg-purple-900/40 text-purple-400" : "bg-orange-900/30 text-orange-400"}`}>
            {contact.source === "apollo" ? "Apollo" : "Hunter"}
          </span>
          {contact.confidence && (
            <span className="text-gray-600 text-xs">{contact.confidence}% confidence</span>
          )}
        </div>
        <div className="flex flex-wrap gap-3 mt-1.5">
          {contact.email && (
            <button
              onClick={() => copy(contact.email)}
              className="text-blue-400 text-xs hover:underline flex items-center gap-1"
            >
              {copied ? "✓ Copied!" : contact.email}
            </button>
          )}
          {contact.phone && (
            <span className="text-gray-400 text-xs">{contact.phone}</span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 shrink-0">
        {contact.email && (
          <button
            onClick={() => copy(contact.email)}
            className="bg-gray-700 hover:bg-gray-600 text-white text-xs px-3 py-1.5 rounded-lg transition"
          >
            {copied ? "Copied!" : "Copy Email"}
          </button>
        )}
        {contact.linkedin && (
          <a
            href={contact.linkedin.startsWith("http") ? contact.linkedin : `https://${contact.linkedin}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-blue-700 hover:bg-blue-600 text-white text-xs px-3 py-1.5 rounded-lg transition"
          >
            LinkedIn
          </a>
        )}
      </div>
    </div>
  );
}

export default function ReportPage() {
  const [report, setReport] = useState<ResearchReport | null>(null);
  const router = useRouter();

  useEffect(() => {
    const stored = sessionStorage.getItem("report");
    if (!stored) { router.push("/"); return; }
    setReport(JSON.parse(stored));
  }, [router]);

  function exportCSV() {
    if (!report) return;
    const rows = [
      ["Company", report.company],
      ["URL", report.url],
      ["Generated At", report.generatedAt],
      ["Overview", report.overview],
      [],
      ["COMPANY PROFILE"],
      ["Legal Name", report.profile.legalName ?? ""],
      ["Founded", report.profile.founded ?? ""],
      ["HQ", report.profile.headquarters ?? ""],
      ["Employees", report.profile.employees ?? ""],
      ["Revenue", report.profile.revenue ?? ""],
      ["Founders", report.profile.founders?.join(", ") ?? ""],
      ["Industry", report.profile.industry ?? ""],
      [],
      ["GROWTH SCORE", report.growthScore.score],
      ["Verdict", report.growthScore.verdict],
      [],
      ["SWOT — STRENGTHS"],
      ...report.swot.strengths.map((s) => [s.point, s.detail]),
      ["SWOT — WEAKNESSES"],
      ...report.swot.weaknesses.map((s) => [s.point, s.detail]),
      ["SWOT — OPPORTUNITIES"],
      ...report.swot.opportunities.map((s) => [s.point, s.detail]),
      ["SWOT — THREATS"],
      ...report.swot.threats.map((s) => [s.point, s.detail]),
      [],
      ["SALES TRIGGERS"],
      ["Type", "Signal", "Action"],
      ...report.salesTriggers.map((t) => [t.type, t.signal, t.action]),
      [],
      ["TECH STACK"],
      ["Name", "Category"],
      ...report.techStack.map((t) => [t.name, t.category]),
      [],
      ["RECENT NEWS"],
      ["Title", "Source", "Date", "URL"],
      ...report.recentNews.map((n) => [n.title, n.source, n.date, n.url]),
      [],
      ["COMPETITORS"],
      ...report.competitors.map((c) => [c.name, c.url]),
    ];

    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.company}-research.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportPDF() {
    if (!report) return;
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    const margin = 14;
    let y = 20;

    const addSection = (title: string, lines: string[]) => {
      if (y > 260) { doc.addPage(); y = 20; }
      doc.setFontSize(11); doc.setFont("helvetica", "bold");
      doc.text(title, margin, y); y += 6;
      doc.setFont("helvetica", "normal"); doc.setFontSize(10);
      for (const line of lines) {
        if (y > 270) { doc.addPage(); y = 20; }
        const wrapped = doc.splitTextToSize(line, 180);
        doc.text(wrapped, margin, y);
        y += wrapped.length * 5 + 2;
      }
      y += 6;
    };

    doc.setFontSize(20); doc.setFont("helvetica", "bold");
    doc.text(`${report.company} — Growth Research Report`, margin, y); y += 8;
    doc.setFontSize(9); doc.setFont("helvetica", "normal"); doc.setTextColor(120);
    doc.text(`Generated: ${new Date(report.generatedAt).toLocaleString()}  |  ${report.url}`, margin, y);
    doc.setTextColor(0); y += 10;

    addSection("Overview", [report.overview]);

    const profile = report.profile;
    addSection("Company Profile", [
      profile.legalName ? `Legal Name: ${profile.legalName}` : "",
      profile.founded ? `Founded: ${profile.founded}` : "",
      profile.headquarters ? `HQ: ${profile.headquarters}` : "",
      profile.employees ? `Employees: ${profile.employees}` : "",
      profile.revenue ? `Revenue: ${profile.revenue}` : "",
      profile.founders?.length ? `Founders: ${profile.founders.join(", ")}` : "",
    ].filter(Boolean));

    addSection(`Growth Score: ${report.growthScore.score}/100`, [report.growthScore.verdict]);

    addSection("SWOT — Strengths", report.swot.strengths.map((s) => `• ${s.point}: ${s.detail}`));
    addSection("SWOT — Weaknesses", report.swot.weaknesses.map((s) => `• ${s.point}: ${s.detail}`));
    addSection("SWOT — Opportunities", report.swot.opportunities.map((s) => `• ${s.point}: ${s.detail}`));
    addSection("SWOT — Threats", report.swot.threats.map((s) => `• ${s.point}: ${s.detail}`));

    addSection("Sales Triggers", report.salesTriggers.map((t) => `• [${t.type}] ${t.signal} → ${t.action}`));

    if (report.techStack.length > 0) {
      addSection("Tech Stack", [report.techStack.map((t) => `${t.name} (${t.category})`).join(", ")]);
    }
    if (report.recentNews.length > 0) {
      addSection("Recent News", report.recentNews.map((n) => `• ${n.title} (${n.source}, ${n.date})`));
    }

    doc.save(`${report.company}-research.pdf`);
  }

  if (!report) {
    return (
      <main className="min-h-[100dvh] bg-gray-950 flex items-center justify-center">
        <p className="text-gray-400 animate-pulse">Loading report...</p>
      </main>
    );
  }

  const scoreColor = report.growthScore.score >= 70 ? "text-green-400" : report.growthScore.score >= 40 ? "text-yellow-400" : "text-red-400";
  const scoreBg = report.growthScore.score >= 70 ? "bg-green-500" : report.growthScore.score >= 40 ? "bg-yellow-500" : "bg-red-500";

  const swotColors = {
    strengths: { label: "Strengths", dot: "bg-green-400", text: "text-green-300" },
    weaknesses: { label: "Weaknesses", dot: "bg-red-400", text: "text-red-300" },
    opportunities: { label: "Opportunities", dot: "bg-blue-400", text: "text-blue-300" },
    threats: { label: "Threats", dot: "bg-yellow-400", text: "text-yellow-300" },
  };

  const triggerIcons: Record<string, string> = {
    hiring: "👥", funding: "💰", expansion: "🌍", "tech-gap": "⚙️", news: "📰", other: "📌",
  };

  return (
    <main className="min-h-[100dvh] bg-gray-950 text-white px-4 py-10">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between mb-8 gap-4 flex-wrap">
          <div>
            <button onClick={() => router.push("/")} className="text-gray-400 hover:text-white text-sm mb-3 flex items-center gap-1">
              ← New Search
            </button>
            <h1 className="text-xl sm:text-3xl font-bold">{report.company}</h1>
            <a href={report.url} target="_blank" rel="noopener noreferrer" className="text-blue-400 text-sm hover:underline">{report.url}</a>
            <p className="text-gray-500 text-xs mt-1">Generated {new Date(report.generatedAt).toLocaleString()}</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button onClick={exportCSV} className="bg-gray-800 hover:bg-gray-700 text-white text-sm font-medium px-3 py-2.5 min-h-[44px] rounded-lg transition">Export CSV</button>
            <button onClick={exportPDF} className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-3 py-2.5 min-h-[44px] rounded-lg transition">Export PDF</button>
          </div>
        </div>

        {/* Overview */}
        <section className="bg-gray-900 rounded-xl p-6 mb-4">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Overview</h2>
          <p className="text-gray-200 leading-relaxed">{report.overview}</p>
        </section>

        {/* Company Profile */}
        {Object.values(report.profile).some(Boolean) && (
          <section className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Company Profile</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { label: "Legal Name", value: report.profile.legalName },
                { label: "Founded", value: report.profile.founded },
                { label: "HQ", value: report.profile.headquarters },
                { label: "Employees", value: report.profile.employees },
                { label: "Revenue", value: report.profile.revenue },
                { label: "Industry", value: report.profile.industry },
              ].filter((f) => f.value).map((f, i) => (
                <div key={i} className="bg-gray-800 rounded-xl p-3">
                  <p className="text-gray-500 text-xs mb-1">{f.label}</p>
                  <p className="text-white text-sm font-medium">{f.value}</p>
                </div>
              ))}
              {report.profile.founders && report.profile.founders.length > 0 && (
                <div className="bg-gray-800 rounded-xl p-3 col-span-2 sm:col-span-3">
                  <p className="text-gray-500 text-xs mb-1">Founders / Leadership</p>
                  <p className="text-white text-sm font-medium">{report.profile.founders.join(", ")}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Growth Score */}
        <section className="bg-gray-900 rounded-xl p-6 mb-4">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Growth Score</h2>
          <div className="flex items-center gap-4 mb-4">
            <span className={`text-6xl font-bold ${scoreColor}`}>{report.growthScore.score}</span>
            <div>
              <p className="text-gray-400 text-sm">out of 100</p>
              <p className="text-gray-200 text-sm mt-1">{report.growthScore.verdict}</p>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {Object.entries(report.growthScore.breakdown).map(([key, val]) => (
              <div key={key} className="flex items-center gap-3">
                <span className="text-gray-400 text-xs w-24 sm:w-32 capitalize">{key.replace(/([A-Z])/g, " $1")}</span>
                <div className="flex-1 bg-gray-800 rounded-full h-2">
                  <div className={`${scoreBg} h-2 rounded-full transition-all`} style={{ width: `${val}%` }} />
                </div>
                <span className="text-gray-400 text-xs w-8 text-right">{val}</span>
              </div>
            ))}
          </div>
        </section>

        {/* SWOT */}
        <section className="bg-gray-900 rounded-xl p-6 mb-4">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">SWOT Analysis</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(Object.entries(swotColors) as [keyof typeof swotColors, typeof swotColors.strengths][]).map(([key, cfg]) => (
              <div key={key} className="bg-gray-800 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                  <span className="text-gray-300 text-sm font-semibold">{cfg.label}</span>
                </div>
                <ul className="flex flex-col gap-2">
                  {report.swot[key].map((item, i) => (
                    <li key={i}>
                      <span className={`text-xs font-semibold ${cfg.text}`}>{item.point}</span>
                      <p className="text-gray-400 text-xs mt-0.5">{item.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Sales Triggers */}
        {report.salesTriggers.length > 0 && (
          <section className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Sales Triggers</h2>
            <ul className="flex flex-col gap-3">
              {report.salesTriggers.map((t, i) => (
                <li key={i} className="bg-gray-800 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span>{triggerIcons[t.type] ?? "📌"}</span>
                    <span className="text-gray-300 text-sm font-medium capitalize">{t.type.replace("-", " ")}</span>
                  </div>
                  <p className="text-gray-300 text-sm">{t.signal}</p>
                  <p className="text-blue-400 text-xs mt-1">→ {t.action}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Reviews */}
        {report.reviews?.length > 0 && (
          <section className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Reviews</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {report.reviews.map((r, i) => (
                <a key={i} href={r.url} target="_blank" rel="noopener noreferrer"
                  className="bg-gray-800 rounded-xl p-3 hover:bg-gray-750 transition flex flex-col gap-1">
                  <span className="text-gray-400 text-xs">{r.platform}</span>
                  <div className="flex items-baseline gap-1">
                    {r.rating && <span className="text-yellow-400 font-bold text-lg">{r.rating}</span>}
                    {r.rating && <span className="text-gray-500 text-xs">/ 5</span>}
                    {!r.rating && <span className="text-blue-400 text-sm font-medium">Listed</span>}
                  </div>
                  {r.count && <span className="text-gray-500 text-xs">{r.count} reviews</span>}
                  {r.sentiment && <p className="text-gray-500 text-xs mt-1 line-clamp-2">{r.sentiment}</p>}
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Social Profiles */}
        {report.socialProfiles?.length > 0 && (
          <section className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Social Media Presence</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {report.socialProfiles.map((s, i) => (
                <div key={i} className={`rounded-xl p-3 flex flex-col gap-1 ${s.present ? "bg-gray-800" : "bg-gray-900 border border-gray-800 opacity-50"}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300 text-sm font-medium">{s.platform}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${s.present ? "bg-green-900/40 text-green-400" : "bg-red-900/30 text-red-400"}`}>
                      {s.present ? "Active" : "None"}
                    </span>
                  </div>
                  {s.followers && <span className="text-gray-400 text-xs">{s.followers} followers</span>}
                  {s.present && s.url && (
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-blue-400 text-xs hover:underline truncate">{s.url}</a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Job Postings */}
        {report.jobPostings?.length > 0 && (
          <section className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Hiring Activity</h2>
            <p className="text-gray-500 text-xs mb-4">{report.jobPostings.length} active posting{report.jobPostings.length !== 1 ? "s" : ""} found — growth signal</p>
            <ul className="flex flex-col gap-3">
              {report.jobPostings.map((j, i) => (
                <li key={i}>
                  <a href={j.url} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline text-sm font-medium">{j.title}</a>
                  <p className="text-gray-400 text-xs mt-1">{j.snippet}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Tech Stack */}
        {report.techStack.length > 0 && (
          <section className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Tech Stack</h2>
            <div className="flex flex-wrap gap-2">
              {report.techStack.map((t, i) => (
                <span key={i} className="bg-gray-800 text-gray-200 text-sm px-3 py-1 rounded-full border border-gray-700">
                  {t.name}<span className="text-gray-500 ml-1 text-xs">· {t.category}</span>
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Recent News */}
        {report.recentNews.length > 0 && (
          <section className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Recent News</h2>
            <ul className="flex flex-col gap-4">
              {report.recentNews.map((item, i) => (
                <li key={i}>
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline font-medium">{item.title}</a>
                  <p className="text-gray-400 text-sm mt-1">{item.snippet}</p>
                  <p className="text-gray-600 text-xs mt-1">{item.source} · {item.date}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Competitors */}
        {report.competitors.length > 0 && (
          <section className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Competitors</h2>
            <ul className="flex flex-col gap-3">
              {report.competitors.map((c, i) => (
                <li key={i}>
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline font-medium text-sm">{c.name}</a>
                  <p className="text-gray-400 text-sm mt-1">{c.snippet}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Growth Signals */}
        {report.growthSignals.length > 0 && (
          <section className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Growth Signals</h2>
            <ul className="flex flex-col gap-3">
              {report.growthSignals.map((s, i) => (
                <li key={i} className="text-gray-300 text-sm flex gap-2">
                  <span className="text-green-400 mt-0.5">↑</span><span>{s}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Key Contacts */}
        {report.contacts?.length > 0 && (
          <section className="bg-gray-900 rounded-xl p-6 mb-4">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Key Contacts</h2>
            <p className="text-gray-500 text-xs mb-4">
              Decision makers found via Apollo &amp; Hunter.io
              {report.emailPattern && (
                <span className="ml-2 bg-gray-800 text-blue-400 px-2 py-0.5 rounded text-xs font-mono">
                  pattern: {report.emailPattern}
                </span>
              )}
            </p>
            <div className="flex flex-col gap-3">
              {report.contacts.map((c, i) => (
                <ContactCard key={i} contact={c} />
              ))}
            </div>
          </section>
        )}

        {/* Outreach Generator */}
        <OutreachGenerator report={report} />

        {/* Financial Model */}
        <FinancialModel report={report} />
      </div>
    </main>
  );
}
