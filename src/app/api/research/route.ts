import { NextRequest, NextResponse } from "next/server";
import { runResearch } from "@/lib/agent";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { input, companyName } = await req.json();

    if (!input || typeof input !== "string") {
      return NextResponse.json({ error: "Missing input" }, { status: 400 });
    }

    const report = await runResearch(input.trim(), companyName?.trim() || "");
    return NextResponse.json(report);
  } catch (err) {
    console.error("Research error:", err);
    return NextResponse.json({ error: "Research failed. Check API keys and try again." }, { status: 500 });
  }
}
