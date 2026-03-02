import { NextRequest, NextResponse } from "next/server";
import { findLeads } from "@/lib/leads";
import { RevenueRange, LeadMode } from "@/types/research";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { location, category, mode, revenueRange } = await req.json();
    if (!location) return NextResponse.json({ error: "Location required" }, { status: 400 });

    const leads = await findLeads(
      location.trim(),
      category?.trim() ?? "",
      (mode ?? "local") as LeadMode,
      (revenueRange ?? "any") as RevenueRange
    );

    return NextResponse.json({ leads });
  } catch (err) {
    console.error("Leads error:", err);
    return NextResponse.json({ error: "Search failed. Check API keys and try again." }, { status: 500 });
  }
}
