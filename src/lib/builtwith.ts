import { TechStack } from "@/types/research";

const BUILTWITH_API_KEY = process.env.BUILTWITH_API_KEY;
const BASE_URL = "https://api.builtwith.com/v21/api.json";

export async function getTechStack(domain: string): Promise<TechStack[]> {
  const clean = domain.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const url = `${BASE_URL}?KEY=${BUILTWITH_API_KEY}&LOOKUP=${clean}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`BuiltWith error: ${res.status}`);
  const data = await res.json();

  const techs: TechStack[] = [];
  const results = data.Results?.[0]?.Result?.Paths?.[0]?.Technologies ?? [];

  for (const tech of results) {
    techs.push({
      name: tech.Name ?? "",
      category: tech.Categories?.[0] ?? "Other",
      tag: tech.Tag ?? undefined,
    });
  }

  return techs.slice(0, 20);
}
