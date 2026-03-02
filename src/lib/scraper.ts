import * as cheerio from "cheerio";

const PAGES_TO_SCRAPE = ["", "/about", "/about-us", "/team", "/press", "/company"];
const TIMEOUT = 8000;

async function fetchPage(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; ResearchBot/1.0)" },
    });
    if (!res.ok) return "";
    return await res.text();
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

function extractText(html: string): string {
  const $ = cheerio.load(html);
  $("script, style, nav, footer, header, iframe, noscript, svg").remove();
  const text = $("body").text().replace(/\s+/g, " ").trim();
  return text.slice(0, 3000);
}

export async function scrapeCompany(baseUrl: string): Promise<string> {
  const base = baseUrl.replace(/\/$/, "");
  const results: string[] = [];

  await Promise.all(
    PAGES_TO_SCRAPE.map(async (path) => {
      const html = await fetchPage(`${base}${path}`);
      if (html) {
        const text = extractText(html);
        if (text.length > 100) results.push(text);
      }
    })
  );

  // Deduplicate and join
  const combined = [...new Set(results)].join("\n\n---\n\n");
  return combined.slice(0, 6000);
}
