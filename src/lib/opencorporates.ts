import { CompanyProfile } from "@/types/research";

const BASE_URL = "https://api.opencorporates.com/v0.4/companies/search";

export async function getPublicRecords(company: string): Promise<Partial<CompanyProfile>> {
  try {
    const url = `${BASE_URL}?q=${encodeURIComponent(company)}&format=json&per_page=1`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; ResearchBot/1.0)" },
    });
    if (!res.ok) return {};
    const data = await res.json();
    const result = data?.results?.companies?.[0]?.company;
    if (!result) return {};

    return {
      legalName: result.name ?? undefined,
      founded: result.incorporation_date ?? undefined,
      headquarters: result.registered_address?.locality
        ? `${result.registered_address.locality}, ${result.registered_address.country}`
        : undefined,
    };
  } catch {
    return {};
  }
}
