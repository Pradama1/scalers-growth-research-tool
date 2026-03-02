import { NextRequest, NextResponse } from "next/server";
import { findDecisionMakers } from "@/lib/apollo";
import { hunterDomainSearch } from "@/lib/hunter";
import { Contact } from "@/types/research";

export async function POST(req: NextRequest) {
  const { domain } = await req.json();
  if (!domain) return NextResponse.json({ error: "Domain required" }, { status: 400 });

  const clean = domain.replace(/^https?:\/\//, "").replace(/\/$/, "").replace(/^www\./, "").split("/")[0];

  const [apolloContacts, hunterData] = await Promise.all([
    findDecisionMakers(clean).catch(() => []),
    hunterDomainSearch(clean).catch(() => ({ pattern: "", contacts: [] })),
  ]);

  const seen = new Set<string>();
  const contacts: Contact[] = [...apolloContacts, ...hunterData.contacts].filter((c) => {
    const key = c.email || c.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return NextResponse.json({ contacts, emailPattern: hunterData.pattern });
}
