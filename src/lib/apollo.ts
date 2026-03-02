import { Contact } from "@/types/research";

const APOLLO_API_KEY = process.env.APOLLO_API_KEY;
const BASE = "https://api.apollo.io/v1";

async function apolloPost(endpoint: string, body: Record<string, unknown>) {
  const res = await fetch(`${BASE}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-cache",
      "x-api-key": APOLLO_API_KEY!,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Apollo error: ${res.status}`);
  return res.json();
}

export async function findDecisionMakers(domain: string): Promise<Contact[]> {
  const data = await apolloPost("/mixed_people/search", {
    q_organization_domains: domain,
    person_seniorities: ["owner", "founder", "c_suite", "vp", "director"],
    per_page: 10,
    page: 1,
  });

  const people: Record<string, unknown>[] = data.people ?? [];
  return people.slice(0, 10).map((p) => {
    const phones = (p.phone_numbers as Record<string, string>[] | undefined) ?? [];
    return {
      name: String(p.name ?? ""),
      title: String(p.title ?? ""),
      email: String(p.email ?? ""),
      linkedin: String(p.linkedin_url ?? ""),
      phone: phones[0]?.sanitized_number ?? "",
      photoUrl: String(p.photo_url ?? ""),
      source: "apollo" as const,
      confidence: null,
    };
  }).filter((c) => c.name);
}

export interface ApolloCompanyData {
  employees: string;
  revenue: string;
  funding: string;
  industry: string;
  founded: string;
  phone: string;
  linkedin: string;
  description: string;
}

export async function enrichCompany(domain: string): Promise<ApolloCompanyData | null> {
  try {
    const data = await apolloPost("/organizations/search", {
      q_organization_domains: domain,
      page: 1,
      per_page: 1,
    });

    const org = (data.organizations as Record<string, unknown>[])?.[0];
    if (!org) return null;

    return {
      employees: org.estimated_num_employees ? String(org.estimated_num_employees) : "",
      revenue: String(org.annual_revenue_printed ?? ""),
      funding: org.total_funding_printed ? `${org.total_funding_printed} raised` : "",
      industry: String(org.industry ?? ""),
      founded: org.founded_year ? String(org.founded_year) : "",
      phone: String(org.sanitized_phone ?? org.phone ?? ""),
      linkedin: String(org.linkedin_url ?? ""),
      description: String(org.short_description ?? ""),
    };
  } catch {
    return null;
  }
}
