import { Contact } from "@/types/research";

const HUNTER_API_KEY = process.env.HUNTER_API_KEY;
const BASE = "https://api.hunter.io/v2";

async function hunterGet(endpoint: string, params: Record<string, string>) {
  const url = new URL(`${BASE}${endpoint}`);
  url.searchParams.set("api_key", HUNTER_API_KEY!);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Hunter error: ${res.status}`);
  return res.json();
}

export interface HunterDomainResult {
  pattern: string;
  contacts: Contact[];
}

export async function hunterDomainSearch(domain: string): Promise<HunterDomainResult> {
  const data = await hunterGet("/domain-search", { domain, limit: "10" });
  const emails: Record<string, unknown>[] = data.data?.emails ?? [];
  const pattern: string = data.data?.pattern ?? "";

  const contacts: Contact[] = emails
    .filter((e) => e.value)
    .map((e) => ({
      name: [e.first_name, e.last_name].filter(Boolean).join(" "),
      title: String(e.position ?? ""),
      email: String(e.value ?? ""),
      linkedin: String(e.linkedin ?? ""),
      phone: "",
      photoUrl: "",
      source: "hunter" as const,
      confidence: typeof e.confidence === "number" ? e.confidence : null,
    }))
    .filter((c) => c.name || c.email);

  return { pattern, contacts };
}
