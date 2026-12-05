# PauseFirst AI — Fraud Shield

Real-time AI scam interrupter and family co-pilot built for **PromptWars X Quad Bengaluru** (*Hack2Skill | Google for Developers | Quad AI*) — **Challenge: Fraud Shield: Fighting AI-Powered Scams**.

- **Live App:** https://pausefirst-fraud-shield.abhishekholagundi.workers.dev
- **Repository:** https://github.com/ABHISHEKHOLAGUNDI/promptwars

---

## Problem & Approach
Every scam relies on two stages before financial or data loss occurs:
1. **The Approach:** Calls, SMS, WhatsApp, video calls, fake websites, courier notices, or job offers impersonating police, banks, relatives, or employers.
2. **The Hook:** Psychological pressure — artificial urgency, secrecy/isolation (*"do not hang up or tell anyone"*), authority fear (*"Digital Arrest / CBI / RBI"*), and payment or screen-share coercion.

**PauseFirst AI** goes deep on **interrupting the Hook in real time** (while inspecting Approach messages, screenshots, and links) for panicked, non-tech-savvy users (elderly parents, first-time smartphone users, students, job seekers).

---

## Key Features
- **Instant Panic Mode & Parent Simple Mode:** High-contrast accessible UI with a 1-tap **Parent Simple Mode** toggle (removes technical charts and shows only oversized verdict, voice read-aloud, reply scripts, and family WhatsApp verification), 1-tap calming voice guide (`speechSynthesis`), and `1930` Cyber Crime Helpline access.
- **Multimodal Screenshot / Fake Warrant / UPI QR Scanner (OpenAI Vision):** Users can upload or paste screenshots of WhatsApp threats, fake CBI/Police arrest notices, KYC SMS, or UPI collect screens. `gpt-4o-mini` Vision extracts visible text, URLs, and visual spoofing cues and feeds them directly into the Hook analyzer.
- **Live Speakerphone Call Co-Pilot:** Browser Web Speech API (`SpeechRecognition`) transcribes live calls alongside SMS/WhatsApp/Email/URL/UPI inputs.
- **Hybrid Forensic + Dual-AI Engine:**
  - **5-Axis Psychological Hook Analyzer:** Detects *Urgency & Panic Deadlines*, *Secrecy & Isolation*, *Authority & Brand Spoofing*, *Money/OTP/Remote-Access Coercion*, and *Relative Emergency / Voice-Clone* patterns.
  - **Link & Live Cloudflare DNS Forensics:** Flags IP links, `.apk` downloads, URL shorteners, risky TLDs, brand lookalike domains, and performs live DNS-over-HTTPS resolution via `cloudflare-dns.com/dns-query`.
  - **OpenAI (`gpt-4o-mini`) + Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct`) Fallback:** Generates calm plain-English explanations, 3 immediate action steps, and exact *"Say This / Reply This"* scripts.
- **Pause & Ask My Family (`/verify/:id`):** Creates a live Cloudflare D1 check-in link (shareable via WhatsApp) so a trusted family member can review the risk breakdown and confirm *"Scam — Hang Up"* in real time.
- **1-Click `1930` / `cybercrime.gov.in` Incident Report Draft:** Copies a formatted incident summary with timestamp, scam category, risk score, suspect URLs, and red flags for immediate reporting.
- **2-Minute Safe-Word & Survival Playbook (`/playbook`):** Helps families set a shared safe-word to defeat AI voice-cloning scams.

---

## Architecture
- **Frontend:** React 18 + Vite + Tailwind CSS served via **Cloudflare Workers Static Assets** (`./dist`)
- **Backend API:** **Hono** running on **Cloudflare Workers** (`server/index.ts`, `server/forensics.ts`, `server/ai.ts`)
- **AI Inference:** **OpenAI API (`gpt-4o-mini` Text + Vision)** with **Cloudflare Workers AI** (`AI` binding) fallback
- **Database:** **Cloudflare D1** (`DB` binding, SQLite migrations in `drizzle/migrations/0000_initial.sql`)

---

## Local Development & Deployment
```bash
npm install
npm run db:migrate:local
npm run build
npm run worker:dev
```

Deploy to Cloudflare Workers:
```bash
npx wrangler login
npx wrangler d1 create fraud-shield-db
# Update database_id in wrangler.jsonc, then:
npx wrangler d1 execute fraud-shield-db --remote --file=./drizzle/migrations/0000_initial.sql
npx wrangler secret put OPENAI_API_KEY
npm run build
npx wrangler deploy
```
