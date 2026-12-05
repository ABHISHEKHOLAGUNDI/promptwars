# PauseFirst AI — Fraud Shield

Real-time **Hook-Stage Scam Interrupter** and **Family Co-Pilot** built for **PromptWars X Quad Bengaluru** (*Hack2Skill | Google for Developers | Quad AI*) — **Challenge: Fraud Shield: Fighting AI-Powered Scams**.

- **Live App:** https://pausefirst-fraud-shield.abhishekholagundi.workers.dev
- **Repository:** https://github.com/ABHISHEKHOLAGUNDI/promptwars

---

## Why PauseFirst AI Is Different
Most anti-scam tools are passive link checkers or generic chat wrappers that expect a panicked user to type carefully and read essays. **PauseFirst AI** goes deep on **Stage 02: The Hook** — built specifically for **scared, rushed, non-tech-savvy users** (elderly parents, first-time smartphone users, students, job seekers) during the critical 30 seconds before money or an OTP is lost:

1. **Zero-Typing 2-Tap Panic Triage:** Shaking or non-tech-savvy users simply tap *who is pressuring them* and *what they are demanding* for an instant verdict, voice guidance, and hang-up script.
2. **60-Second Cooling-Off Shield Timer:** Automatically starts on risky alerts to break artificial scam countdowns (*"Real Police, CBI, and Banks never penalize you for taking 60 seconds to verify."*).
3. **Live Call Interruption Demo + Real-Time Speakerphone Hook Radar:** Highlights psychological pressure triggers (*Authority Spoofing, Isolation, Urgency, Money/OTP Coercion, Relative Emergency*) in real time as phrases appear or play aloud.
4. **WhatsApp Voice Note & Call Recording Transcription (`openai/gpt-4o-transcribe`):** Upload recorded calls or scary voice notes (to catch AI voice-cloned relatives or fake CBI officers).
5. **Multimodal Screenshot / Fake Warrant / UPI QR Vision (`openai/gpt-4.1`):** Upload or paste screenshots of WhatsApp threats, fake arrest notices, KYC SMS, or UPI payment screens.
6. **Verified Official Channel Lookup + Live Cloudflare DNS Forensics:** Displays the real official website and toll-free helpline (SBI, HDFC, ICICI, Axis, RBI, CBI, TRAI, India Post/FedEx, NPCI/UPI) right alongside fake lookalike domains.
7. **Parent Simple Mode + 1-Tap Voice Reply Scripts:** Removes technical clutter and reads firm hang-up scripts aloud for speakerphone use.
8. **Pause & Ask My Family (`/verify/:id`) + 1-Click `1930` Complaint Draft:** Creates a live Cloudflare D1 WhatsApp check-in link for a trusted family member and generates a copy-ready `1930` / `cybercrime.gov.in` incident report.
9. **2-Minute Family Safe-Word Playbook (`/playbook`):** Defeats AI voice-cloning scams with a private family verification code.

---

## Architecture
- **Frontend:** React 18 + Vite + Tailwind CSS served via **Cloudflare Workers Static Assets** (`./dist`)
- **Backend API:** **Hono** running on **Cloudflare Workers** (`server/index.ts`, `server/forensics.ts`, `server/ai.ts`)
- **AI Inference:** **OpenAI API** (`gpt-4.1` Text + Vision, `gpt-4o-transcribe` Audio Transcription) with `gpt-4.1-mini` and **Cloudflare Workers AI** (`@cf/meta/llama-3.1-8b-instruct`) fallbacks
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
