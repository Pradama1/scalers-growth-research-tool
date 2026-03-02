import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { ResearchReport } from "@/types/research";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);

export async function POST(req: NextRequest) {
  const { report, goal }: { report: ResearchReport; goal: string } = await req.json();

  const context = `
Company: ${report.company}
URL: ${report.url}
Overview: ${report.overview}
Industry: ${report.profile.industry ?? "unknown"}
Founders: ${report.profile.founders?.join(", ") ?? "unknown"}
Employees: ${report.profile.employees ?? "unknown"}
Revenue: ${report.profile.revenue ?? "unknown"}
Tech Stack: ${report.techStack.slice(0, 8).map((t) => t.name).join(", ")}
Growth Signals: ${report.growthSignals.slice(0, 3).join(". ")}
Sales Triggers: ${report.salesTriggers.slice(0, 3).map((t) => t.signal).join(". ")}
Outreach Goal: ${goal}
`.trim();

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-lite" });
    const prompt = `You are an expert B2B copywriter. Write personalized outreach using ONLY the data provided. Do not make up information.

${context}

Return ONLY valid JSON (no markdown):
{
  "coldEmail": {
    "subject": "compelling subject line",
    "body": "personalized email body (150-200 words). Reference specific details about their company. End with a clear CTA."
  },
  "linkedinDm": {
    "body": "short LinkedIn DM (60-80 words). Casual, direct, reference something specific about them."
  },
  "whatsappMessage": {
    "body": "very short WhatsApp opener (40-60 words). Conversational."
  },
  "talkingPoints": ["specific insight 1 to mention in a call", "insight 2", "insight 3"]
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().replace(/```json|```/g, "").trim();
    return NextResponse.json(JSON.parse(text));
  } catch {
    // Fallback outreach
    return NextResponse.json({
      coldEmail: {
        subject: `Quick idea for ${report.company}`,
        body: `Hi,\n\nI came across ${report.company} and noticed ${report.growthSignals[0] ?? "you're growing fast"}.\n\n${goal}\n\nWould love to share a few ideas that could help. Are you open to a quick 15-min call this week?\n\nBest,\n[Your name]`,
      },
      linkedinDm: {
        body: `Hey! Saw what ${report.company} is doing — impressive. I work with similar companies on ${goal.toLowerCase()}. Worth a quick chat?`,
      },
      whatsappMessage: {
        body: `Hi! Reached out re: ${report.company}. Have an idea that could help with ${goal.toLowerCase()}. Good time to chat?`,
      },
      talkingPoints: [
        report.growthSignals[0] ?? `${report.company} is actively growing`,
        report.techStack[0] ? `They use ${report.techStack[0].name} — relevant context` : "Research their tech stack",
        report.salesTriggers[0]?.signal ?? "Ask about current challenges",
      ],
    });
  }
}
