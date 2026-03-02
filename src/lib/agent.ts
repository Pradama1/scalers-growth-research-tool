import { ResearchReport } from "@/types/research";
import {
  getCompanyNews, getCompetitors, getGrowthSignals,
  getLeadershipAndRevenue, getReviews, getSocialProfiles, getJobPostings,
} from "./serp";
import { getTechStack } from "./builtwith";
import { analyzeCompany, buildFallbackAnalysis } from "./google";
import { scrapeCompany } from "./scraper";
import { getPublicRecords } from "./opencorporates";
import { findDecisionMakers, enrichCompany } from "./apollo";
import { hunterDomainSearch } from "./hunter";

export async function runResearch(input: string, nameOverride?: string): Promise<ResearchReport> {
  const isUrl = input.startsWith("http");
  const url = isUrl ? input : `https://${input}`;
  const domain = url.replace(/^https?:\/\//, "").replace(/\/$/, "").replace(/\/.*$/, "");
  const cleanDomain = domain.replace(/^www\./, "");

  const companyName = nameOverride ||
    cleanDomain.split(".")[0]
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/[-_]/g, " ")
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  const searchTerm = nameOverride || cleanDomain;
  const siteUrl = `https://${cleanDomain}`;

  // Run all data collection in parallel
  const [
    techStack,
    news,
    competitors,
    growthSignals,
    scrapedContent,
    publicRecords,
    leadership,
    reviews,
    socialProfiles,
    jobPostings,
    apolloContacts,
    apolloCompany,
    hunterData,
  ] = await Promise.all([
    getTechStack(cleanDomain).catch(() => []),
    getCompanyNews(searchTerm).catch(() => []),
    getCompetitors(searchTerm).catch(() => []),
    getGrowthSignals(searchTerm).catch(() => []),
    scrapeCompany(siteUrl).catch(() => ""),
    getPublicRecords(companyName).catch(() => ({})),
    getLeadershipAndRevenue(searchTerm).catch(() => ({ founders: [], revenue: "", employees: "", funding: "" })),
    getReviews(searchTerm, cleanDomain).catch(() => []),
    getSocialProfiles(searchTerm).catch(() => []),
    getJobPostings(searchTerm).catch(() => []),
    findDecisionMakers(cleanDomain).catch(() => []),
    enrichCompany(cleanDomain).catch(() => null),
    hunterDomainSearch(cleanDomain).catch(() => ({ pattern: "", contacts: [] })),
  ]);

  // Summarize reviews for AI context
  const reviewSummary = reviews
    .filter((r) => r.rating)
    .map((r) => `${r.platform}: ${r.rating}/5 (${r.count} reviews)`)
    .join(", ");

  // Social presence summary for AI
  const activeSocials = socialProfiles.filter((s) => s.present).map((s) => s.platform).join(", ");

  const aiData = {
    company: companyName,
    url: siteUrl,
    scrapedContent,
    techStack: techStack.map((t) => t.name),
    news: news.map((n) => n.title),
    growthSignals,
    competitors: competitors.map((c) => c.name),
    publicRecords,
    leadershipRaw: leadership.founders.join(" "),
    revenueRaw: leadership.revenue,
    employeesRaw: leadership.employees,
    reviewSummary,
    activeSocials,
    jobPostings: jobPostings.map((j) => j.title),
  };

  let analysis;
  try {
    analysis = await analyzeCompany(aiData);
  } catch {
    analysis = buildFallbackAnalysis({
      company: companyName,
      techStack: techStack.map((t) => t.name),
      news: news.map((n) => n.title),
      growthSignals,
      publicRecords,
      revenueRaw: leadership.revenue,
      employeesRaw: leadership.employees,
    });
  }

  // Merge Apollo + Hunter contacts, deduplicate by email then name
  const seen = new Set<string>();
  const allContacts = [...apolloContacts, ...hunterData.contacts].filter((c) => {
    const key = c.email || c.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const profile = {
    ...analysis.profile,
    ...Object.fromEntries(Object.entries(publicRecords).filter(([, v]) => v)),
    // Apollo org data takes priority over scraped estimates
    revenue: apolloCompany?.revenue || leadership.revenue || analysis.profile.revenue,
    employees: apolloCompany?.employees || leadership.employees || analysis.profile.employees,
    funding: apolloCompany?.funding || leadership.funding || analysis.profile.funding,
    industry: apolloCompany?.industry || analysis.profile.industry,
    founded: apolloCompany?.founded || analysis.profile.founded,
  };

  return {
    company: companyName,
    url: siteUrl,
    overview: analysis.overview,
    profile,
    contacts: allContacts,
    emailPattern: hunterData.pattern,
    reviews,
    socialProfiles,
    jobPostings,
    techStack,
    recentNews: news,
    competitors,
    growthSignals,
    swot: analysis.swot,
    growthScore: analysis.growthScore,
    salesTriggers: analysis.salesTriggers,
    generatedAt: new Date().toISOString(),
  };
}
