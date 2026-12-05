# PauseFirst AI — Fraud Shield

Real-time AI scam interrupter and family co-pilot built for **PromptWars X Quad Bengaluru** (*Hack2Skill | Google for Developers | Quad AI*) — **Challenge: Fraud Shield: Fighting AI-Powered Scams**.

## Problem & Approach
Every scam relies on two stages before financial or data loss occurs:
1. **The Approach:** Calls, SMS, WhatsApp, fake websites, courier notices, or job offers impersonating police, banks, relatives, or employers.
2. **The Hook:** Psychological pressure — artificial urgency, secrecy/isolation (*"do not hang up or tell anyone"*), authority fear (*"Digital Arrest / CBI / RBI"*), and payment or screen-share coercion.

**PauseFirst AI** goes deep on **interrupting the Hook in real time** (while inspecting Approach messages and links) for panicked, non-tech-savvy users (elderly parents, first-time smartphone users, students, job seekers).

## Key Features
- **Instant Panic Mode & Calm Voice Guide:** High-contrast accessible UI with 1-tap text-to-speech (`speechSynthesis`) calming guidance and `1930` Cyber Crime Helpline quick access.
- **Live Speakerphone Call Co-Pilot:** Browser Web Speech API (`SpeechRecognition`) transcribes live calls alongside SMS/WhatsApp/Email/URL/UPI inputs.
- **Hybrid Forensic + Workers AI Engine:**
  - **5-Axis Psychological Hook Analyzer:** Detects Urgency & Deadlines, Secrecy & Isolation, Authority Spoofing, Money/OTP/Remote-Access Coercion, and Relative Emergency / Voice-Clone patterns.
  - **Link & Live Cloudflare DNS Forensics:** Flags IP links, `.apk` downloads, URL shorteners, risky TLDs, brand lookalike domains, and performs live DNS-over-HTTPS resolution via `cloudflare-dns.com/dns-query`.
  - **Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct`):** Generates calm plain-English explanations, 3 immediate action steps, and exact *"Say This / Reply This"* scripts.
- **Pause & Ask My Family (`/verify/:id`):** Creates a live Cloudflare D1 check-in link (shareable via WhatsApp) so a trusted family member can review the risk breakdown and confirm *"Scam — Hang Up"* in real time.
- **2-Minute Safe-Word & Survival Playbook (`/playbook`):** Helps families set a shared safe-word to defeat AI voice-cloning scams.

## Architecture (100% Cloudflare Free Tier Serverless)
- **Frontend:** React 18 + Vite + Tailwind CSS served via **Cloudflare Workers Static Assets** (`./dist`)
- **Backend API:** **Hono** running on **Cloudflare Workers** (`server/index.ts`, `server/forensics.ts`, `server/ai.ts`)
- **AI Inference:** **Cloudflare Workers AI** (`AI` binding)
- **Database:** **Cloudflare D1** (`DB` binding, SQLite migrations in `drizzle/migrations/0000_initial.sql`)

## Local Development & Deployment
```bash
npm install
npm run db:migrate:local
npm run build
npm run worker:dev
```

Deploy to Cloudflare Workers Free Tier:
```bash
npx wrangler login
npx wrangler d1 create fraud-shield-db
# Update database_id in wrangler.jsonc, then:
npx wrangler d1 execute fraud-shield-db --remote --file=./drizzle/migrations/0000_initial.sql
npm run build
npx wrangler deploy
```
