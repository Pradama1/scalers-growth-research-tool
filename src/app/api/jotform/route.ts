import { NextRequest, NextResponse } from "next/server";

const JOTFORM_API_KEY = process.env.JOTFORM_API_KEY;

function extractSubmissionId(input: string): string {
  // Handle full URLs like https://www.jotform.com/submission/123456789
  const match = input.match(/submission[s]?\/(\d+)/i);
  if (match) return match[1];
  // Handle raw numeric ID
  if (/^\d+$/.test(input.trim())) return input.trim();
  return "";
}

export async function POST(req: NextRequest) {
  const { submissionUrl } = await req.json();

  if (!JOTFORM_API_KEY) {
    return NextResponse.json({ error: "JotForm API key not configured" }, { status: 500 });
  }

  const submissionId = extractSubmissionId(submissionUrl ?? "");
  if (!submissionId) {
    return NextResponse.json({ error: "Invalid submission URL or ID" }, { status: 400 });
  }

  let res: Response;
  try {
    res = await fetch(
      `https://api.jotform.com/submission/${submissionId}?apiKey=${JOTFORM_API_KEY}`
    );
  } catch {
    return NextResponse.json({ error: "Failed to reach JotForm. Check your connection." }, { status: 500 });
  }

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to fetch submission from JotForm" }, { status: 400 });
  }

  const data = await res.json();

  if (data.responseCode !== 200) {
    return NextResponse.json({ error: data.message ?? "JotForm error" }, { status: 400 });
  }

  const answers = data.content?.answers ?? {};

  // Map JotForm answers to a flat key:value object
  const fields: Record<string, string> = {};
  for (const key of Object.keys(answers)) {
    const answer = answers[key];
    const label = answer.text ?? key;
    const value = answer.prettyFormat ?? answer.answer ?? "";
    if (value && typeof value === "string") {
      fields[label] = value;
    }
  }

  return NextResponse.json({ fields, submissionId });
}
