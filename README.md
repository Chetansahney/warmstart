# Warmstart: cold emails that start warm

A cold-emailing tool for reaching founders of Indian startups. You add your background, it ranks founders by what you have in common, writes a short email grounded in those shared facts, and tracks what happens next.

Built for the Proofr founding-engineer assignment, using [Mapped](https://mpped.com) as the reference. Unlike Mapped (investment banking), this tool works from my own hand-built database of Indian startups.

**Cost to run: ₹0.** No API keys, no backend, no paid services. Everything runs in the browser.

## The flow

| Step | Screen | What happens |
|---|---|---|
| 1 | **Your background** | Upload a CV (PDF) or paste text. pdf.js reads it in the browser and dictionaries extract schools, companies, skills, sectors and achievements. You edit what it read and answer a few questions (cities, stages, what you're looking for). |
| 2 | **People** | Ranks all founders in the database. Every point of score comes from a named reason (same school, same past employer, IIT/IIM network, sector interest, stack overlap, city, stage), shown as chips. You can filter, search and shortlist. |
| 3 | **Profile** | Shows a founder's background, the company, why they rank for you, likely email addresses and a live MX (mail server) check. |
| 4 | **Review & send** | A short email built only from shared facts. A truth-check flags any name or number that isn't in your profile or the founder's record. Optional **AI polish** runs an open-source LLM (Qwen2.5-1.5B) in your browser via WebGPU. **Test mode:** emails only go to your own address, through Gmail compose or your mail app. |
| 5 | **Pipeline** | A board and a table: Drafted → Sent → Followed up → Replied → Call booked → Closed. Sending sets a follow-up reminder 4 days out. You can add notes per contact and export a CSV. |
| — | **Startup database** | The 39 startups and 69 founders, plus the email-finding method and a live MX check of every domain. |

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/; deploy to Vercel, Netlify or GitHub Pages
```

Click **Load demo profile** on Step 1 to try it without a CV.

### Email finder / verifier (CLI)

```bash
node scripts/verify-emails.mjs                     # MX + provider for all founders -> data/email-verification.csv
node scripts/verify-emails.mjs --smtp --limit 5 --from probe@yourdomain.com
```

`--smtp` runs RCPT-TO probes. It never sends an email: the script stops before DATA and checks for catch-all domains. It needs outbound port 25, which most home ISPs block, so run it from a small VPS.

## Stack

React 19 + TypeScript + Vite + Tailwind v4, plus pdf.js (CV parsing), WebLLM (optional in-browser LLM) and Cloudflare DNS-over-HTTPS (MX checks). State lives in `localStorage`. There is no server.

```
src/data/startups.json    hand-built database (39 startups, 69 founders)
src/lib/extract.ts        CV -> facts (pdf.js + dictionaries)
src/lib/normalize.ts      alias tables: "IITB" == "IIT Bombay" == "Indian Institute of Technology Bombay"
src/lib/match.ts          explainable scoring
src/lib/compose.ts        grounded email templates + truth-check
src/lib/llm.ts            optional local LLM polish (WebLLM, Qwen2.5-1.5B)
src/lib/emailFinder.ts    email patterns + live MX lookup
scripts/verify-emails.mjs MX + SMTP verification pipeline (Node, zero deps)
```

## Safety

- Test mode is always on in this build. The "To" field is your own address and the founder's address is shown struck through.
- No API keys or secrets are in the repo, and none are needed.
- Founder facts are kept conservative and come from public sources. A blank field means I couldn't confirm it.

See **METHODOLOGY.md** for the full write-up.
