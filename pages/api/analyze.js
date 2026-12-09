import { chat } from "../../lib/openrouter";
import { SYSTEM_PROMPT } from "../../lib/prompt";
import { fetchNewsContext } from "../../lib/research";
import { logAnalysis } from "../../lib/log";

export const config = {
  api: { bodyParser: { sizeLimit: "100kb" } },
  maxDuration: 60,
};

// Best-effort per-IP limit (per server instance). Use Upstash/Redis for a hard limit in production.
const hits = new Map();
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 10;

function rateLimited(ip) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

function cleanMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) return null;
  const out = [];
  for (const m of messages) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const content = m.content.trim();
    if (!content || content.length > 4000) return null;
    out.push({ role: m.role, content });
  }
  if (out[0].role !== "user" || out[out.length - 1].role !== "user") return null;
  return out;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!process.env.OPENROUTER_API_KEY) {
    return res.status(500).json({ error: "Server is missing OPENROUTER_API_KEY." });
  }

  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "unknown";
  if (rateLimited(ip)) {
    return res.status(429).json({ error: "Too many requests. Please wait a minute and try again." });
  }

  const messages = cleanMessages(req.body?.messages);
  if (!messages) {
    return res.status(400).json({
      error: "Send { messages: [...] } with up to 20 user/assistant messages (max 4000 chars each), starting and ending with a user message.",
    });
  }

  try {
    const news = await fetchNewsContext(messages[0].content);
    const system = news
      ? `${SYSTEM_PROMPT}\n\nRECENT NEWS HEADLINES (context only; do not claim facts beyond them):\n${news}`
      : SYSTEM_PROMPT;

    const { text, truncated } = await chat([{ role: "system", content: system }, ...messages]);
    if (!text) return res.status(502).json({ error: "The AI returned an empty reply. Please try again." });

    if (messages.length === 1) {
      logAnalysis({ idea: messages[0].content, reply: text, model: process.env.OPENROUTER_MODEL || "openrouter/auto" });
    }
    return res.status(200).json({ text, truncated });
  } catch (e) {
    console.error("analyze failed:", e?.message || e);
    const timedOut = e?.name === "AbortError";
    return res.status(502).json({ error: timedOut ? "The AI took too long to respond. Please try again." : e?.message || "AI request failed." });
  }
}
