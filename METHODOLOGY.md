# Warmstart: Methodology

*Draft for the Google Doc. Paste it into a Google Doc, edit it in your own voice, and set sharing to "Anyone with the link".*

## Approach

**The problem as I understood it.** A cold email to a founder works when it gives them a real reason to care. "Fellow IIT Madras person" gets a reply. "I'm passionate about your vision" doesn't. Mapped's core insight is that this reason (shared school, employer or interest) can be found automatically and ranked. So the product is really three systems:

1. **Facts:** turn a messy CV into a small set of structured, verifiable facts about the user.
2. **Ranking:** score every person in a database by overlapping facts, and show *why*.
3. **Writing:** turn the top overlaps into a short, true email, then let the user review, send and track it.

**What I built.** Warmstart covers the full loop: add your background → ranked people → profile view → review and send (test mode) → pipeline. It sits on a hand-built database of 43 Indian startups and 78 founders.

**From a minimal brief to a product.** I used Mapped end to end and wrote down its flow (onboarding questions, the "what we read" panel, ranked people with a connection column, drafts, pipeline). Then I made three decisions before writing any code:

- **Trust over magic.** Every ranking point and every sentence in an email must trace back to a fact the user can see. That made explainable scoring and template-grounded writing the default, with an LLM as an optional polish layer, not the source of truth.
- **Frugal by architecture, not by cutting corners.** The whole app is a static site. CV parsing, ranking, email writing and even the LLM run in the browser. Hosting is free and the marginal cost per user is zero.
- **Small, real data beats big, fake data.** 43 companies I'd actually want to work at, with founder facts I could stand behind, plus an email pipeline that I ran on all of them.

## Data sourcing

**How I sourced it.** I started from companies I'd want to join, then widened the list using public sources: company websites and About pages, founder LinkedIn profiles, YC's public directory, Indian startup press (Inc42, YourStory, Economic Times), and company engineering blogs and careers pages. For each company I recorded the domain, HQ city, founding year, stage, sectors and tech tags. For each founder I recorded their role, education, prior employers, location and a one-line bio.

**Rule for founder facts:** I only include a fact when it is widely and consistently reported. Otherwise I leave the field empty. A blank means "not confirmed", never "doesn't exist". A wrong "fellow alum" claim in a cold email is worse than none.

**Fact-check pass.** After the first draft I checked every founder against web sources. It caught real errors, which is exactly why this step matters: one co-founder I had listed under IIT Kanpur actually studied at UC Berkeley, another was IIT Bombay rather than IIT Kharagpur, one had turned down IIT Bombay for Mumbai University, and two past employers had no support at all, so I removed them. It also caught companies that had changed: Fi wound down its consumer banking, Unacademy was acquired by upGrad, and some founders had moved on. I removed those (a cold email to a founder who has left the company bounces or goes nowhere) and then added nine startups whose founders I could verify: five early-stage AI companies (Composio, Smallest.ai, Bolna, Nurix AI, Atomicwork), plus CodeAnt AI, Emergent, Pixxel and Skyroot Aerospace. Where sources disagreed (for example, which IIT one Skyroot co-founder attended), I left the field blank.

**How I chose them.** My criteria:
- **Engineering culture:** product and tech are core, not a side function (Zerodha, Razorpay, Postman, Hasura, Zoho).
- **Ownership for early hires:** places where an intern ships real things.
- **Hard problems:** payments at population scale, Indic LLMs (Sarvam), EV hardware (Ather), logistics (Zepto, Blinkit).
- **Spread:** across fintech, AI, devtools, SaaS, consumer, D2C, edtech, health and EV, and across stages: Early (8), Growth (9), Late (14), Listed (12). Late-stage companies have the most reliable founder information, while early-stage founders (Composio, CodeAnt AI, Smallest.ai, Bolna, Nurix AI, Atomicwork, Sarvam, Krutrim) are where a cold email has the best odds of a personal reply.

**Scaling the database.** Sources that are legal and cheap at scale: YC and accelerator directories, Startup India / DPIIT listings, MCA21 company master data (director names are public), founders' own public pages, and job boards to detect hiring. Enrichment like education and employers would come from founders' public profiles with their consent, or from licensed data providers, not from scraping against a site's terms.

## Email-finding method

**Pipeline (implemented in `scripts/verify-emails.mjs` and the app's profile page):**

1. **Name + domain** from the database.
2. **Generate candidates** from common startup patterns, ordered by prior: `first@` (the most common at Indian startups, especially for founders), `first.last@`, `firstlast@`, `flast@`, `firstl@`, `f.last@`.
3. **MX lookup** (free DNS) to confirm the domain receives mail and identify the provider. This runs live in the browser over Cloudflare DNS-over-HTTPS.
4. **SMTP RCPT probe** from a server with port 25 open: `EHLO → MAIL FROM → RCPT TO:<candidate>` → read the response code → `QUIT`. **No email is ever sent.** Before trusting a 250, probe a random address on the same domain: if that is accepted too, the domain is **catch-all** and SMTP can't tell you anything.
5. **Evidence for catch-all or ambiguous domains:** learn the company's pattern from any publicly listed address on the same domain (press contacts, GitHub commit emails, conference talks), then apply it.
6. **Confidence label:** `verified` (RCPT 250, not catch-all), `likely` (catch-all + pattern evidence), `unknown`. Only `verified` and `likely` are sendable, and the first sends go out slowly to protect the sender's domain.

**Real-sample result (ran it on all 78 founders, 43 domains):**
- All 43 domains have valid MX records.
- Mail providers: **Google Workspace 33 domains (64 of 78 founders)**, Microsoft 365 4, Proofpoint 2, Mimecast 1, Zoho 1, other 2.
- This matters because Google normally rejects unknown mailboxes at RCPT, so SMTP verification is informative for about 82% of the founders in this sample. Gateway-protected domains (Proofpoint, Mimecast) tend to accept everything and need pattern evidence instead.
- I found a real edge case: **pattern collisions.** Zerodha's two co-founders share a surname, so `nkamath@zerodha.com` fits both (same for Emergent's `mjha@`). The pipeline only trusts patterns that are unique per person.
- I couldn't run the SMTP step from my home connection because the ISP blocks outbound port 25, which is normal. The script is built for a small VPS that allows port 25.

**Cost per 1,000 founders** (estimates; check vendor pricing before relying on them):

| Item | Cost |
|---|---|
| Candidate generation + DNS MX | ₹0 |
| VPS with port 25 + a throwaway probe domain | ~$5–6/month + ~$10/year. Thousands of probes a day at polite rates, so **< $0.01 per founder** |
| Catch-all/ambiguous domains (~20%) through a commercial finder's paid tier, as a fallback | roughly $0.02–0.05 per lookup → **~$4–10** |
| **Total** | **~$10–15 per 1,000 founders**, versus roughly $30–100 for running everyone through a commercial finder |

## Matching and personalisation

**Normalisation first.** Most of the matching quality comes from alias tables: "IITB" = "IIT Bombay" = "Indian Institute of Technology Bombay", "Bain" = "Bain & Company", and so on. Without that, a better model doesn't help.

**Explainable scoring.** Each founder gets points only from named reasons, all shown in the UI:

| Reason | Weight | Why |
|---|---|---|
| Same school | 40 | The strongest warm hook; alumni reply most |
| Same past employer (or you worked at their company) | 32 | Shared context and credibility |
| Same school family (IIT↔IIT, IIM↔IIM) | 10 | Weak but real |
| Sector you're interested in | 12 each (max 2) | Signals genuine interest |
| Stack overlap | 3 per tag (max 4) | Signals you can contribute |
| Preferred city / hometown / stage | 6 each | Practical fit |

**Keeping emails true.**
- The draft is assembled from the **top reason** (hook), **your headline and an achievement copied verbatim from your CV** (proof), **the company's one-liner + skill overlap** (why them) and **one small ask** (a 15-minute call). It never invents a connection.
- The **"Grounded on" panel** lists the facts the draft used.
- A **truth-check** scans the draft, including your edits and any AI polish, for proper nouns and numbers that don't appear in your profile or the founder's record, and flags them (for example, adding "3 years at Google" gets flagged right away).
- **AI polish** (optional) runs Qwen2.5-1.5B-Instruct locally with a strict prompt: rephrase only, no new names, numbers or flattery. Its output goes through the same truth-check.
- Drafts stay under ~130 words, and Regenerate cycles through phrasing variants.

## Tools and AI used

- **AI coding:** Claude Code (Claude Opus) for scaffolding, components and pair-debugging. I made the product decisions, the data rules and the review, and verified the flow end to end in a browser.
- **Models:** Qwen2.5-1.5B-Instruct (Apache-2.0) through **WebLLM**, running on the user's GPU in the browser, so there's no API key and no inference cost.
- **Free tools:** pdf.js (CV text extraction), Cloudflare DNS-over-HTTPS (MX checks), Node's built-in `dns`/`net` (verification script), Gmail compose links / `mailto:` (sending), Vite, React, Tailwind and lucide icons.

## Tech stack and architecture

```
Browser (static site, no backend)
├─ Step 1  pdf.js → extract.ts (dictionaries + normalize.ts) → Profile (editable)
├─ Step 2  match.ts: Profile × startups.json → ranked people with reasons
├─ Step 3  compose.ts: top reasons → grounded draft → truth-check
│          └─ llm.ts (optional): WebLLM Qwen2.5-1.5B rephrase → truth-check again
├─ Send    Gmail compose / mailto, To = your own address (test mode)
├─ Track   store.tsx: drafts + outreach history in localStorage, CSV export
└─ MX      emailFinder.ts → Cloudflare DoH
Server-side (optional, offline)
└─ scripts/verify-emails.mjs: MX + SMTP RCPT + catch-all → data/email-verification.csv
```

**Why this stack:** a static site means free hosting (Vercel, Netlify, GitHub Pages), no database to secure, and private by default because the CV never leaves the device. TypeScript keeps the scoring and data contracts honest. Template-first writing is deterministic and testable, and the LLM only adds polish.

## Costs

- **Today:** ₹0. Free static hosting, no API calls, the LLM runs on the user's device, and DNS checks are free.
- **At scale (10k users/month):** still roughly ₹0 for the app. Costs would come from:
  - **Email verification:** about $10–15 per 1,000 founders, paid once per founder and shared by every user.
  - **Real sending:** Gmail/Outlook OAuth (free) so emails go from the user's own mailbox, as Mapped does.
  - **Server-side LLM** for users without WebGPU: an open model on a rented GPU or a cheap hosted endpoint, roughly $0.0005–0.002 per email.
  - **Sync:** Postgres (e.g. Supabase free tier, then about $25/month) for cross-device sync.

## Limitations and trade-offs

- **Database size:** 43 startups and 78 founders. I chose accuracy over volume. Founder facts were checked against public reporting in December 2026, but people change roles, so a real product would re-check them before every campaign.
- **Tested on a real CV, and it was wrong at first:** my own CV produced Google and Amazon as past employers (from "Google Summer of Code", "Google Maps API", "AWS" and "Amazon ML Summer School"), missed my real internships, and found no college because BIT Mesra wasn't in the dictionary. I changed the parser to read the CV by section: employers now come only from the Experience section, unknown colleges fall back to the Education section's first institution line, and wrapped bullet points are rejoined so achievements are quoted whole.
- **CV parsing is dictionary-based:** fast, private and predictable, but it misses unknown colleges and companies (the user can add them in one click). An LLM extractor would generalise better. That was a deliberate trade-off for privacy and zero cost.
- **SMTP verification isn't run from the browser:** browsers can't open port 25. It runs as a script, and I couldn't execute that step from a home connection.
- **No real sending integration:** test mode uses Gmail compose links, so attachments are manual. Real sending would use Gmail OAuth with scheduled sends and reply detection.
- **Reply tracking is manual:** you update the status yourself. Automating it needs mailbox read access through OAuth.
- **AI polish needs WebGPU** (desktop Chrome or Edge) and a ~1 GB one-time model download. The grounded draft works everywhere.
- **localStorage only:** no accounts or sync. It's private, but data is tied to one browser.

## Beyond the product

**What I'd add beyond Mapped:**
1. **Signal-based timing:** rank by *when* to email as well as *who*. Signals: a fresh funding round, a new job post, a founder's recent post or talk. A good email at the right moment beats a perfect email at a random one.
2. **Warm-path finder:** before a cold email, check for a warm intro, such as a senior from your college who now works there, and draft *that* ask instead.
3. **Proof-of-work attachments:** auto-build a one-page "why me for X" with 2–3 relevant projects, linked in the email. For startups, a tiny tailored artifact (a bug report or a feature mock) gets far more replies than a resume.
4. **Reply-rate learning loop:** with OAuth-based reply detection, learn which reasons and phrasings get replies, per sector and seniority, and feed that back into the ranking weights. This is the real moat.
5. **Two-sided:** Proofr already has the community. Let startups opt in with "we're hiring interns, here's our preferred contact", which turns cold email into consented intros and gives clean, verified data for free.

**Engineering to scale:** keep the client-first design for privacy. Add a thin API (Postgres + a job queue) for the shared founder graph and verification cache, verify each founder once and reuse it across all users, use OAuth sending with per-user rate limits and warm-up, and add an evaluation set of real emails scored for truthfulness and specificity so model changes don't regress quality.

**Direction as a product owner:** the north-star metric is **replies that turn into conversations per 100 emails**, not emails sent. That means protecting founders' inboxes: cap volume, require review, never auto-blast, and make every email specific. If founders learn that a Warmstart email is always worth reading, the channel stays valuable for everyone, and that's the long-term defensibility.
