/** Optional: store each analysis in Supabase. Silent no-op unless both env vars are set. */
let client = null;

export async function logAnalysis(row) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  try {
    if (!client) {
      const { createClient } = await import("@supabase/supabase-js");
      client = createClient(url, key, { auth: { persistSession: false } });
    }
    await client.from("idea_analyses").insert(row);
  } catch (e) {
    console.error("Supabase log failed:", e?.message || e);
  }
}
