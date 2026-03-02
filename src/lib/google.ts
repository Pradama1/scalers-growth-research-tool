import { GoogleGenerativeAI } from "@google/generative-ai";
import { CompanyProfile, SWOT, GrowthScore, SalesTrigger } from "@/types/research";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);

export interface AIAnalysis {
  overview: string;
  profile: CompanyProfile;
  swot: SWOT;
  growthScore: GrowthScore;
  salesTriggers: SalesTrigger[];
}

export async function analyzeCompany(data: {
  company: string;
  url: string;
  scrapedContent: string;
  techStack: string[];
  news: string[];
  growthSignals: string[];
  competitors: string[];
  publicRecords: Partial<CompanyProfile>;
  leadershipRaw: string;
  revenueRaw: string;
  employeesRaw: string;
  reviewSummary?: string;
  activeSocials?: string;
  jobPostings?: string[];
}): Promise<AIAnalysis> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-lite" });

  const prompt = `You are a senior growth analyst. Analyze this company and return a single JSON object.

Company: ${data.company}
URL: ${data.url}
Website content: ${data.scrapedContent.slice(0, 3000)}
Tech stack: ${data.techStack.slice(0, 15).join(", ")}
Recent news: ${data.news.join(" | ")}
Growth signals: ${data.growthSignals.join(" | ")}
Competitors found: ${data.competitors.join(", ")}
Public records: ${JSON.stringify(data.publicRecords)}
Leadership raw data: ${data.leadershipRaw}
Revenue raw data: ${data.revenueRaw}
Employees raw: ${data.employeesRaw}
Reviews: ${data.reviewSummary ?? "none found"}
Active social platforms: ${data.activeSocials ?? "unknown"}
Job postings: ${data.jobPostings?.join(", ") ?? "none"}

Return ONLY valid JSON (no markdown, no explanation):
{
  "overview": "3-4 sentence company overview covering what they do, market position, and growth stage",
  "profile": {
    "legalName": "string or null",
    "founded": "year or null",
    "headquarters": "city, country or null",
    "employees": "range or number or null",
    "revenue": "estimate or null",
    "founders": ["name1", "name2"],
    "industry": "string",
    "description": "one line description"
  },
  "swot": {
    "strengths": [{"point": "short title", "detail": "explanation"}],
    "weaknesses": [{"point": "short title", "detail": "explanation"}],
    "opportunities": [{"point": "short title", "detail": "explanation"}],
    "threats": [{"point": "short title", "detail": "explanation"}]
  },
  "growthScore": {
    "score": 0-100,
    "breakdown": {
      "webPresence": 0-100,
      "techMaturity": 0-100,
      "growthSignals": 0-100,
      "marketPosition": 0-100
    },
    "verdict": "one sentence verdict on growth trajectory"
  },
  "salesTriggers": [
    {
      "type": "hiring|funding|expansion|tech-gap|news|other",
      "signal": "what was observed",
      "action": "what a salesperson should do with this"
    }
  ]
}

Be specific. Use real data where available. Include 3-4 items per SWOT category and 3-5 sales triggers.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().replace(/```json|```/g, "").trim();
  return JSON.parse(text);
}

// Fallback when AI is unavailable
export function buildFallbackAnalysis(data: {
  company: string;
  techStack: string[];
  news: string[];
  growthSignals: string[];
  publicRecords: Partial<CompanyProfile>;
  revenueRaw: string;
  employeesRaw: string;
}): AIAnalysis {
  return {
    overview: [
      data.techStack.length > 0 ? `${data.company} uses a ${data.techStack.slice(0, 3).join(", ")}-based tech stack.` : "",
      data.news.length > 0 ? `Recent coverage: ${data.news[0]}.` : "",
      data.growthSignals.length > 0 ? data.growthSignals[0] : "",
      "Enable Google AI billing to generate a full AI-powered analysis.",
    ].filter(Boolean).join(" "),
    profile: {
      ...data.publicRecords,
      revenue: data.revenueRaw || undefined,
      employees: data.employeesRaw || undefined,
    },
    swot: {
      strengths: [
        { point: "Tech Stack", detail: data.techStack.length > 0 ? `Uses ${data.techStack.slice(0, 5).join(", ")}` : "Tech stack data unavailable" },
        { point: "Web Presence", detail: "Company has an active web presence" },
      ],
      weaknesses: [
        { point: "Limited Public Data", detail: "Insufficient public data to fully assess weaknesses" },
      ],
      opportunities: [
        { point: "Growth Signals", detail: data.growthSignals[0] ?? "Monitor for hiring and expansion signals" },
      ],
      threats: [
        { point: "Competitors", detail: "Competitive landscape requires further analysis" },
      ],
    },
    growthScore: {
      score: Math.min(100, 30 + data.techStack.length * 2 + data.growthSignals.length * 5 + data.news.length * 3),
      breakdown: {
        webPresence: 50,
        techMaturity: Math.min(100, data.techStack.length * 5),
        growthSignals: Math.min(100, data.growthSignals.length * 15),
        marketPosition: 40,
      },
      verdict: "Enable Google AI billing for a full growth assessment.",
    },
    salesTriggers: data.growthSignals.slice(0, 3).map((s) => ({
      type: "other" as const,
      signal: s,
      action: "Research this signal further and reach out with a relevant value proposition.",
    })),
  };
}

// Keep backward-compatible export for financial model
export async function generateOverview(
  company: string,
  techStack: string[],
  news: string[],
  growthSignals: string[]
): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-lite" });
  const prompt = `Write a concise 3-4 sentence company overview for "${company}".
Tech Stack: ${techStack.slice(0, 10).join(", ")}
Recent News: ${news.slice(0, 3).join(" | ")}
Growth Signals: ${growthSignals.slice(0, 3).join(" | ")}
Focus on: what they do, tech maturity, key growth indicators. Be factual and direct.`;
  const result = await model.generateContent(prompt);
  return result.response.text();
}
