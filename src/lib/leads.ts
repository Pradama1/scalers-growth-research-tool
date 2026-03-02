import { LeadBusiness, RevenueRange, LeadMode } from "@/types/research";
import { findLocalBusinesses, findHighProfileLeads, checkBusinessSocial } from "./serp";

export async function findLeads(
  location: string,
  category: string,
  mode: LeadMode = "local",
  revenueRange: RevenueRange = "any"
): Promise<LeadBusiness[]> {
  // Fetch raw businesses based on mode
  const raw = mode === "highprofile"
    ? await findHighProfileLeads(category || "businesses", location)
    : await findLocalBusinesses(location, category);

  // Filter by revenue range before doing social checks (saves API calls)
  const filtered = revenueRange === "any"
    ? raw
    : raw.filter((b) => b.revenueRange === revenueRange);

  // Check social presence in parallel batches of 5
  const results: LeadBusiness[] = [];
  const batchSize = 5;

  for (let i = 0; i < filtered.length; i += batchSize) {
    const batch = filtered.slice(i, i + batchSize);
    const checked = await Promise.all(
      batch.map(async (b) => {
        const social = await checkBusinessSocial(b.name).catch(() => ({
          socialScore: "none" as const,
          socialDetails: {
            facebook: false, instagram: false,
            linkedin: false, twitter: false, runningAds: false,
          },
        }));
        return { ...b, ...social };
      })
    );
    results.push(...checked);
  }

  // Sort: no social first, then low, then active
  return results.sort((a, b) => {
    const order = { none: 0, low: 1, active: 2 };
    return order[a.socialScore] - order[b.socialScore];
  });
}
