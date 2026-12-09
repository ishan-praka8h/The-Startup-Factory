import { chat } from "./openrouter";

const cache = new Map(); // idea -> { at, text }
const TTL = 10 * 60 * 1000;

/** Optional: recent headlines about the idea's space via NewsAPI. Returns "" if disabled or on any failure. */
export async function fetchNewsContext(idea) {
  if (!process.env.NEWS_API_KEY) return "";
  const hit = cache.get(idea);
  if (hit && Date.now() - hit.at < TTL) return hit.text;
  try {
    const q = await chat(
      [
        { role: "system", content: "Turn the startup idea into a 3-6 word news search query. Reply with the query only." },
        { role: "user", content: idea },
      ],
      { maxTokens: 20, timeoutMs: 10000 }
    );
    const query = q.text.replace(/["\n]/g, " ").trim();
    if (!query) return "";
    const r = await fetch(
      `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&language=en&sortBy=relevancy&pageSize=5`,
      { headers: { "X-Api-Key": process.env.NEWS_API_KEY } }
    );
    const j = await r.json();
    const text = (j.articles || [])
      .map((a) => `- ${a.title} (${a.source?.name || "unknown"}, ${String(a.publishedAt || "").slice(0, 10)})`)
      .join("\n");
    if (cache.size > 200) cache.clear();
    cache.set(idea, { at: Date.now(), text });
    return text;
  } catch {
    return "";
  }
}
