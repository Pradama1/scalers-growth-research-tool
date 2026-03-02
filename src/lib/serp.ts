import { NewsItem, Competitor, ReviewPlatform, SocialProfile, JobPosting, LeadBusiness, SocialScore, RevenueRange } from "@/types/research";

const SERP_API_KEY = process.env.SERP_API_KEY;
const BASE_URL = "https://serpapi.com/search.json";

async function serpFetch(params: Record<string, string>) {
  const url = new URL(BASE_URL);
  url.searchParams.set("api_key", SERP_API_KEY!);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`SerpAPI error: ${res.status}`);
  return res.json();
}

export async function getCompanyNews(searchTerm: string): Promise<NewsItem[]> {
  const data = await serpFetch({ q: `"${searchTerm}" news`, tbm: "nws", num: "5" });
  const results = data.news_results ?? [];
  return results.map((r: Record<string, string>) => ({
    title: r.title ?? "",
    url: r.link ?? "",
    date: r.date ?? "",
    snippet: r.snippet ?? "",
    source: r.source ?? "",
  }));
}

export async function getCompetitors(searchTerm: string): Promise<Competitor[]> {
  const data = await serpFetch({
    q: `"${searchTerm}" competitors OR alternatives`,
    num: "5",
  });
  const results = data.organic_results ?? [];
  return results.slice(0, 5).map((r: Record<string, string>) => ({
    name: r.title ?? "",
    url: r.link ?? "",
    snippet: r.snippet ?? "",
  }));
}

export async function getGrowthSignals(searchTerm: string): Promise<string[]> {
  const data = await serpFetch({
    q: `"${searchTerm}" funding OR growth OR hiring OR partnership OR expansion`,
    num: "5",
  });
  const results = data.organic_results ?? [];
  return results
    .slice(0, 5)
    .map((r: Record<string, string>) => r.snippet ?? "")
    .filter(Boolean);
}

export async function getLeadershipAndRevenue(searchTerm: string): Promise<{
  founders: string[];
  revenue: string;
  employees: string;
  funding: string;
}> {
  const [leaderRes, revenueRes] = await Promise.all([
    serpFetch({ q: `"${searchTerm}" CEO OR founder OR "founded by" OR owner`, num: "5" }),
    serpFetch({ q: `"${searchTerm}" revenue OR "annual revenue" OR employees OR funding OR raised`, num: "5" }),
  ]);

  const leaderSnippets = (leaderRes.organic_results ?? [])
    .map((r: Record<string, string>) => r.snippet ?? "")
    .filter(Boolean).join(" ");

  const revenueSnippets = (revenueRes.organic_results ?? [])
    .map((r: Record<string, string>) => r.snippet ?? "")
    .filter(Boolean).join(" ");

  const revenueMatch = revenueSnippets.match(/\$[\d,.]+\s*(million|billion|M|B|K)?/i);
  const employeeMatch = revenueSnippets.match(/(\d[\d,]+)\s*(employees|staff|people|team members)/i);
  const fundingMatch = revenueSnippets.match(/raised\s+\$[\d,.]+\s*(million|billion|M|B)?/i);

  return {
    founders: leaderSnippets ? [leaderSnippets.slice(0, 500)] : [],
    revenue: revenueMatch ? revenueMatch[0] : "",
    employees: employeeMatch ? employeeMatch[1] : "",
    funding: fundingMatch ? fundingMatch[0] : "",
  };
}

export async function getReviews(searchTerm: string, domain: string): Promise<ReviewPlatform[]> {
  const platforms = [
    { name: "Google", q: `"${searchTerm}" site:google.com/maps OR "google reviews" stars rating` },
    { name: "Trustpilot", q: `"${searchTerm}" site:trustpilot.com reviews` },
    { name: "G2", q: `"${searchTerm}" site:g2.com reviews` },
    { name: "Glassdoor", q: `"${searchTerm}" site:glassdoor.com reviews rating` },
    { name: "Yelp", q: `"${searchTerm}" site:yelp.com reviews` },
  ];

  // Also try Google Maps directly for the domain
  let mapsResult: ReviewPlatform | null = null;
  try {
    const mapsData = await serpFetch({ engine: "google_maps", q: searchTerm, type: "search" });
    const place = mapsData.local_results?.[0];
    if (place) {
      mapsResult = {
        platform: "Google Maps",
        rating: place.rating ? `${place.rating}` : "",
        count: place.reviews ? `${place.reviews}` : "",
        url: place.link ?? `https://maps.google.com/?q=${encodeURIComponent(searchTerm)}`,
        sentiment: place.description ?? "",
      };
    }
  } catch { /* silent fail */ }

  const results: ReviewPlatform[] = [];
  if (mapsResult) results.push(mapsResult);

  await Promise.all(
    platforms.slice(1).map(async (p) => {
      try {
        const data = await serpFetch({ q: p.q, num: "2" });
        const topResult = (data.organic_results ?? [])[0];
        if (!topResult) return;

        const snippet: string = topResult.snippet ?? "";
        const ratingMatch = snippet.match(/(\d+\.?\d*)\s*(\/\s*5|stars?|out of 5)/i) ??
          snippet.match(/(\d+\.?\d*)\s*star/i);
        const countMatch = snippet.match(/([\d,]+)\s*(reviews?|ratings?)/i);

        if (ratingMatch || countMatch) {
          results.push({
            platform: p.name,
            rating: ratingMatch ? ratingMatch[1] : "",
            count: countMatch ? countMatch[1] : "",
            url: topResult.link ?? "",
            sentiment: snippet.slice(0, 150),
          });
        }
      } catch { /* silent fail */ }
    })
  );

  // Also check app stores
  try {
    const appData = await serpFetch({ q: `"${searchTerm}" site:apps.apple.com OR site:play.google.com app`, num: "2" });
    const appResults = appData.organic_results ?? [];
    for (const r of appResults.slice(0, 2)) {
      const url: string = r.link ?? "";
      if (url.includes("apps.apple.com")) {
        results.push({ platform: "App Store", rating: "", count: "", url, sentiment: r.snippet ?? "" });
      } else if (url.includes("play.google.com")) {
        results.push({ platform: "Google Play", rating: "", count: "", url, sentiment: r.snippet ?? "" });
      }
    }
  } catch { /* silent fail */ }

  void domain;
  return results;
}

export async function getSocialProfiles(searchTerm: string): Promise<SocialProfile[]> {
  // One search to find all social presence
  const data = await serpFetch({
    q: `"${searchTerm}" site:facebook.com OR site:instagram.com OR site:linkedin.com/company OR site:twitter.com OR site:tiktok.com OR site:youtube.com`,
    num: "10",
  });

  const organic = data.organic_results ?? [];
  const kg = data.knowledge_graph ?? {};

  const platformMap: Record<string, SocialProfile> = {};

  // Check knowledge graph social links
  const kgSocials = kg.profiles ?? kg.social_profiles ?? [];
  for (const s of kgSocials) {
    const url: string = s.link ?? s.url ?? "";
    const platform = detectPlatform(url);
    if (platform) {
      platformMap[platform] = { platform, url, followers: "", present: true };
    }
  }

  // Check organic results
  for (const r of organic) {
    const url: string = r.link ?? "";
    const platform = detectPlatform(url);
    if (platform && !platformMap[platform]) {
      const snippet: string = r.snippet ?? "";
      const followers = extractFollowers(snippet);
      platformMap[platform] = { platform, url, followers, present: true };
    }
  }

  // Mark absent platforms
  const allPlatforms = ["Facebook", "Instagram", "LinkedIn", "Twitter/X", "TikTok", "YouTube"];
  for (const p of allPlatforms) {
    if (!platformMap[p]) {
      platformMap[p] = { platform: p, url: "", followers: "", present: false };
    }
  }

  return Object.values(platformMap);
}

function detectPlatform(url: string): string | null {
  if (url.includes("facebook.com")) return "Facebook";
  if (url.includes("instagram.com")) return "Instagram";
  if (url.includes("linkedin.com")) return "LinkedIn";
  if (url.includes("twitter.com") || url.includes("x.com")) return "Twitter/X";
  if (url.includes("tiktok.com")) return "TikTok";
  if (url.includes("youtube.com")) return "YouTube";
  return null;
}

function extractFollowers(text: string): string {
  const match = text.match(/([\d,.]+[KkMmBb]?)\s*(followers|subscribers|likes|fans)/i);
  return match ? match[1] : "";
}

export async function getJobPostings(searchTerm: string): Promise<JobPosting[]> {
  const data = await serpFetch({
    q: `"${searchTerm}" jobs OR hiring OR careers OR "we're hiring"`,
    num: "5",
  });
  const results = data.organic_results ?? [];
  return results.slice(0, 5).map((r: Record<string, string>) => ({
    title: r.title ?? "",
    url: r.link ?? "",
    snippet: r.snippet ?? "",
  }));
}

// ─── Lead Finder ───────────────────────────────────────────────────────────

function estimateRevenue(reviewCount: string): { label: string; range: RevenueRange } {
  const count = parseInt(reviewCount.replace(/,/g, ""), 10) || 0;
  if (count >= 500) return { label: "$5M+", range: "10m+" };
  if (count >= 200) return { label: "$2M – $5M", range: "2m-10m" };
  if (count >= 50)  return { label: "$500K – $2M", range: "500k-2m" };
  if (count >= 10)  return { label: "$100K – $500K", range: "100k-500k" };
  return { label: "< $100K", range: "under100k" };
}

export async function findLocalBusinesses(
  location: string,
  category: string
): Promise<Omit<LeadBusiness, "socialScore" | "socialDetails">[]> {
  let data: { local_results?: Record<string, string | number>[] };
  try {
    data = await serpFetch({
      engine: "google_local",
      q: `${category || "businesses"} near ${location}`,
      location,
      num: "20",
    });
  } catch {
    return [];
  }

  const results = data.local_results ?? [];
  return results.slice(0, 20).map((r: Record<string, string | number>) => {
    const reviewCount = r.reviews ? String(r.reviews) : "";
    const rev = estimateRevenue(reviewCount);
    return {
      name: String(r.title ?? ""),
      address: String(r.address ?? ""),
      phone: String(r.phone ?? ""),
      website: String(r.website ?? ""),
      rating: r.rating ? String(r.rating) : "",
      reviewCount,
      category: String(r.type ?? category),
      estimatedRevenue: rev.label,
      revenueRange: rev.range,
      mapsUrl: String(r.place_id_search ?? ""),
      isHighProfile: false,
      snippet: String(r.description ?? ""),
    };
  });
}

export async function findHighProfileLeads(
  industry: string,
  location: string
): Promise<Omit<LeadBusiness, "socialScore" | "socialDetails">[]> {
  // Multiple targeted searches to find high-profile businesses
  const queries = [
    `top ${industry} companies in ${location}`,
    `best ${industry} in ${location} revenue`,
    `largest ${industry} businesses ${location}`,
    `leading ${industry} ${location} Inc 5000 OR "fastest growing"`,
  ];

  const allResults: Omit<LeadBusiness, "socialScore" | "socialDetails">[] = [];
  const seen = new Set<string>();

  await Promise.all(
    queries.map(async (q) => {
      try {
        const data = await serpFetch({ q, num: "5", gl: "us" });
        const organic = data.organic_results ?? [];
        for (const r of organic) {
          const name: string = r.title ?? "";
          const url: string = r.link ?? "";
          const snippet: string = r.snippet ?? "";
          if (!name || seen.has(name.toLowerCase())) continue;
          seen.add(name.toLowerCase());

          // Extract revenue signals from snippet
          const revenueMatch = snippet.match(/\$[\d,.]+\s*(million|billion|M|B|K)?/i);
          const revenueStr = revenueMatch ? revenueMatch[0] : "";

          // Estimate range from revenue mention or snippet signals
          let revenueRange: RevenueRange = "500k-2m";
          const lowerSnippet = snippet.toLowerCase();
          if (lowerSnippet.includes("billion") || lowerSnippet.includes("fortune")) revenueRange = "10m+";
          else if (lowerSnippet.includes("million")) revenueRange = "2m-10m";
          else if (revenueStr) revenueRange = "500k-2m";

          allResults.push({
            name: name.replace(/\s*[-|–].*$/, "").trim(),
            address: location,
            phone: "",
            website: url,
            rating: "",
            reviewCount: "",
            category: industry,
            estimatedRevenue: revenueStr || "Est. $500K+",
            revenueRange,
            mapsUrl: "",
            isHighProfile: true,
            snippet,
          });
        }
      } catch { /* silent fail */ }
    })
  );

  return allResults.slice(0, 20);
}

export async function checkBusinessSocial(businessName: string): Promise<{
  socialScore: SocialScore;
  socialDetails: LeadBusiness["socialDetails"];
}> {
  // One search to check all social presence
  const [socialData, adsData] = await Promise.all([
    serpFetch({
      q: `"${businessName}" site:facebook.com OR site:instagram.com OR site:linkedin.com OR site:twitter.com`,
      num: "5",
    }).catch(() => ({ organic_results: [] })),
    serpFetch({
      q: `"${businessName}" facebook ads OR "running ads" OR "sponsored" -site:facebook.com/ads/library`,
      num: "3",
    }).catch(() => ({ organic_results: [] })),
  ]);

  const organicUrls: string[] = (socialData.organic_results ?? []).map(
    (r: Record<string, string>) => r.link ?? ""
  );
  const kgSocials = (socialData.knowledge_graph?.social_profiles ?? []).map(
    (s: Record<string, string>) => s.link ?? ""
  );
  const allUrls = [...organicUrls, ...kgSocials];

  const facebook = allUrls.some((u) => u.includes("facebook.com"));
  const instagram = allUrls.some((u) => u.includes("instagram.com"));
  const linkedin = allUrls.some((u) => u.includes("linkedin.com"));
  const twitter = allUrls.some((u) => u.includes("twitter.com") || u.includes("x.com"));
  const runningAds = (adsData.organic_results ?? []).length > 0;

  const activeCount = [facebook, instagram, linkedin, twitter].filter(Boolean).length;
  const socialScore: SocialScore =
    activeCount === 0 ? "none" : activeCount <= 1 ? "low" : "active";

  return {
    socialScore,
    socialDetails: { facebook, instagram, linkedin, twitter, runningAds },
  };
}
