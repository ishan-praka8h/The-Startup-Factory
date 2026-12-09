const BASE = process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";

export async function chat(messages, { maxTokens = 1500, timeoutMs = 45000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.SITE_URL || "http://localhost:3000",
        "X-Title": "The Startup Factory",
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "openrouter/auto",
        max_tokens: maxTokens,
        messages,
      }),
      signal: ctrl.signal,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j?.error?.message || `AI service error (${r.status})`);
    const choice = j?.choices?.[0];
    return {
      text: (choice?.message?.content || "").trim(),
      truncated: choice?.finish_reason === "length",
    };
  } finally {
    clearTimeout(timer);
  }
}
