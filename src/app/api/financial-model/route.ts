import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { FinancialQuestion, FinancialPlan, AdChannel } from "@/types/research";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);

// POST /api/financial-model?step=questions  → returns AI questions
// POST /api/financial-model?step=plan       → returns full ad plan
export async function POST(req: NextRequest) {
  const step = req.nextUrl.searchParams.get("step") ?? "questions";
  const body = await req.json();

  if (step === "questions") {
    return getQuestions(body);
  }
  return getPlan(body);
}

async function getQuestions(body: {
  budget: number;
  company: string;
  overview: string;
  industry?: string;
}) {
  const { budget, company, overview } = body;

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-lite" });
    const prompt = `You are a growth marketing strategist. A client wants to run paid ads for "${company}".

Company overview: ${overview}
Total budget: $${budget}

Generate exactly 5 smart, specific questions to ask before building their ad strategy. Return ONLY a valid JSON array, no markdown:
[
  {"id":"q1","question":"...","type":"select","options":["...","...","..."]},
  {"id":"q2","question":"...","type":"text"},
  ...
]

Question types: "select" (with options array), "text" (free text), "number".
Make questions specific to this company and budget size.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().replace(/```json|```/g, "").trim();
    const questions: FinancialQuestion[] = JSON.parse(text);
    return NextResponse.json({ questions });
  } catch {
    // Fallback questions if AI fails
    const questions: FinancialQuestion[] = [
      {
        id: "q1",
        question: "What is the primary goal of this ad campaign?",
        type: "select",
        options: ["Brand awareness", "Lead generation", "Direct sales / conversions", "App installs / sign-ups"],
      },
      {
        id: "q2",
        question: "Who is your target audience? (age range, location, interests)",
        type: "text",
      },
      {
        id: "q3",
        question: "Which platforms does your audience spend the most time on?",
        type: "select",
        options: ["Facebook & Instagram (Meta)", "Google Search & YouTube", "LinkedIn", "TikTok"],
      },
      {
        id: "q4",
        question: "What is the campaign timeline?",
        type: "select",
        options: ["1 month", "3 months", "6 months", "Ongoing"],
      },
      {
        id: "q5",
        question: "What is the average value of one new customer to your business? ($)",
        type: "number",
      },
    ];
    return NextResponse.json({ questions });
  }
}

async function getPlan(body: {
  budget: number;
  company: string;
  overview: string;
  answers: Record<string, string>;
}) {
  const { budget, company, overview, answers } = body;
  const answersText = Object.entries(answers)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-lite" });
    const prompt = `You are a senior paid media strategist. Build a detailed ad spend plan.

Company: ${company}
Overview: ${overview}
Total Budget: $${budget}
Client Answers:
${answersText}

Return ONLY a valid JSON object (no markdown):
{
  "totalBudget": ${budget},
  "summary": "2-3 sentence strategic overview",
  "channels": [
    {
      "name": "Meta (Facebook/Instagram)",
      "budget": 1800,
      "percentage": 60,
      "rationale": "why this platform",
      "expectedResults": "estimated reach/leads/conversions",
      "adTypes": ["Video ads", "Carousel ads"]
    }
  ],
  "timeline": "month by month breakdown",
  "creativeRecommendations": ["specific creative tip 1", "tip 2", "tip 3"],
  "warnings": ["any risks or things to watch"]
}

Allocate the full $${budget} budget across the right channels for this company. Be specific and realistic.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().replace(/```json|```/g, "").trim();
    const plan: FinancialPlan = JSON.parse(text);
    return NextResponse.json(plan);
  } catch {
    // Fallback plan if AI fails
    const goal = answers.q1 ?? "lead generation";
    const platform = answers.q3 ?? "Meta";
    const isLeadGen = goal.toLowerCase().includes("lead");

    const channels: AdChannel[] = [
      {
        name: "Meta (Facebook & Instagram)",
        budget: Math.round(budget * 0.55),
        percentage: 55,
        rationale: "Widest reach for awareness and lead gen with strong targeting options.",
        expectedResults: isLeadGen
          ? `Est. ${Math.round((budget * 0.55) / 12)} leads at ~$12 CPL`
          : `Est. ${Math.round((budget * 0.55) / 0.02)} impressions`,
        adTypes: ["Video ads", "Lead form ads", "Retargeting carousel"],
      },
      {
        name: "Google Search",
        budget: Math.round(budget * 0.3),
        percentage: 30,
        rationale: "Capture high-intent buyers actively searching for your solution.",
        expectedResults: `Est. ${Math.round((budget * 0.3) / 2.5)} clicks at ~$2.50 CPC`,
        adTypes: ["Search ads", "Responsive display ads"],
      },
      {
        name: "Content & Creative Testing",
        budget: Math.round(budget * 0.15),
        percentage: 15,
        rationale: "Reserve for A/B testing creatives and finding winning angles.",
        expectedResults: "2-3 winning ad creatives identified",
        adTypes: ["Split test static", "UGC-style video"],
      },
    ];

    const plan: FinancialPlan = {
      totalBudget: budget,
      summary: `For ${company}, we recommend splitting the $${budget} budget across Meta and Google to maximize reach and capture high-intent traffic. ${platform.includes("LinkedIn") ? "LinkedIn is included given the B2B audience." : ""}`,
      channels,
      timeline: `Month 1: Test phase — run all channels at lower spend, identify top performers.\nMonth 2: Scale winners, cut underperformers.\nMonth 3+: Full budget on proven channels, introduce retargeting.`,
      creativeRecommendations: [
        "Lead with a problem-solution hook in the first 3 seconds of video ads",
        "Use social proof (testimonials, case studies) in retargeting ads",
        "Test at least 3 different headlines per ad set before scaling",
        "Match landing page messaging to each ad creative",
      ],
      warnings: [
        `$${budget} is a lean budget — focus on 1-2 platforms initially rather than spreading thin`,
        "Allow 2-3 weeks of learning phase before judging campaign performance",
      ],
    };
    return NextResponse.json(plan);
  }
}
