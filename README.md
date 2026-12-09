# The Startup Factory: site + AI backend

A Next.js project. The website lives in `public/index.html`; the AI analyst calls `POST /api/analyze`, which keeps your API key and system prompt on the server.

## Run locally
```bash
npm install
cp .env.example .env.local     # then put your OpenRouter key in OPENROUTER_API_KEY
npm run dev                    # http://localhost:3000
```

## Deploy (Vercel)
Push to GitHub, import the repo in Vercel, add the variables from `.env.example` under Settings > Environment Variables, deploy.

## API
`POST /api/analyze`
```json
{ "messages": [ { "role": "user", "content": "My idea: ..." } ] }
```
Send the whole conversation each time (the server is stateless). Up to 20 messages, 4000 characters each, starting and ending with a user message.
Returns `{ "text": "...", "truncated": false }`, or `{ "error": "..." }` with status 400, 429 or 5xx.

## Files
- `pages/api/analyze.js`: validation, per-IP rate limit, calls the model
- `lib/prompt.js`: the analyst's instructions (edit to change its behavior)
- `lib/openrouter.js`: OpenRouter client (`OPENROUTER_MODEL` picks the model)
- `lib/research.js`: optional recent headlines via NewsAPI (`NEWS_API_KEY`)
- `lib/log.js` + `supabase/schema.sql`: optional saving of each first-turn idea and reply to Supabase

## Things to know
- The rate limiter is in-memory, so it is per server instance. Use Upstash/Redis for a strict limit.
- Turning on Supabase logging stores founders' ideas. Tell users and keep the table private (the schema enables RLS with no public policies).
- NewsAPI's free plan is for development only; check its terms before using it in production.
- Google Trends has no official API, so it is not wired in.
