# PauseFirst — Real-Time Stage 02 (The Hook) Scam Interrupter & Family Co-Pilot

Built solo for **PromptWars X Quad Bengaluru** (*Hack2Skill | Google for Developers | Quad AI*) — **Challenge: Fraud Shield: Fighting AI-Powered Scams**.

- **Live Deployed App:** https://pausefirst-fraud-shield.abhishekholagundi.workers.dev
- **Public GitHub Repo:** https://github.com/ABHISHEKHOLAGUNDI/promptwars

---

## Hackathon Rubric Alignment
| Evaluation Criterion | How PauseFirst Delivers |
| :--- | :--- |
| **Stage Targeted** | **Stage 02 (The Hook)** — interrupts artificial urgency, authority impersonation, isolation/secrecy, and asset coercion in real time before money or OTPs are lost. |
| **Target Persona** | Elderly parents, first-time smartphone users, students, and job seekers who are scared, rushed, and under live call/chat pressure. |
| **In-the-Moment Utility** | 1-Tap **Active Speakerphone Deterrent**, **Zero-Typing 2-Tap Panic Triage**, **60s Cooling-Off Timer**, **Live Rebuttal Coach**, **120s Emergency Freeze Protocol**, and **Live Family WhatsApp Check-In** (`/verify/:id`). |
| **Verified Live Accuracy** | **18 / 18 (100%)** across Digital Arrest, TRAI SIM, Meesho/Valmo COD & QR, Blinkit QR refund, `*401*` call-forwarding, BESCOM utility cut, `.apk` spyware, credit card points, OLX QR, AI voice-cloning, Telegram tasks, crypto/IPO, Hinglish threats + 4 legitimate controls (Uber ride PIN, bank alert, login OTP, interview invite). |
| **Architecture Flow** | **User Input** (Speakerphone Mic / Voice Note / Screenshot Vision / 2-Tap Triage) → **29-Signature RAG Dataset** (`server/scamDataset.ts`) + **5-Axis Hook & Live DNS Forensics** (`server/forensics.ts`) → **OpenAI `gpt-4.1` / Workers AI Edge Fallback** (`server/ai.ts`) → **Active Deterrent + D1 Family Verify** |

---

## 1. Problem Focus: Going Deep on Stage 02 (The Hook)
Every scam has two stages before financial or data loss occurs:
1. **The Approach:** Calls, SMS, WhatsApp, video calls, fake websites, courier notices, or job ads.
2. **The Hook:** Psychological pressure — fake authority (Police/CBI/RBI), secrecy & isolation (*"do not hang up or tell anyone"*), artificial urgency (*"transfer within 30 minutes"*), AI voice-cloned emergencies, and payment/OTP/remote-access coercion.

**PauseFirst** goes deep on **interrupting The Hook in real time** for **scared, rushed, non-tech-savvy users** (elderly parents, first-time smartphone users, students, job seekers) — delivering practical action in seconds rather than acting as a passive chatbot.

---

## 2. Immediate, In-the-Moment Capabilities (Not a Concept Demo)
- **RAG Threat-Intelligence Dataset (`server/scamDataset.ts`):** Matches incoming messages against 29 curated Indian & global scam signatures and legitimate safety baselines (Digital Arrest, TRAI SIM, Income Tax/e-Challan, Meesho/Valmo COD & QR, Blinkit/Zepto/Swiggy refund QR, Amazon/Flipkart scratch cards, `*401*` call-forwarding, BESCOM/utility cuts, `.apk` wedding/e-challan spyware, credit card reward points, OLX buyer QR, AI voice-cloning, Telegram tasks, IPO/USDT pig-butchering, Hinglish threats, and safe ride/bank/login/interview baselines) and injects top matches directly into `openai/gpt-4.1`.
- **Auto-Interrupt Live Speakerphone Mic + Voice Note Transcription:** Listens to speakerphone calls via Web Speech API and auto-triggers real-time Hook analysis during pauses, or transcribes uploaded WhatsApp voice notes / call recordings via `openai/gpt-4o-transcribe` (with `whisper-1` fallback).
- **Zero-Typing 2-Tap Panic Triage:** Shaking or elderly users tap *who is pressuring them* + *what they are demanding* to receive an instant verdict without typing a single word.
- **Multimodal Screenshot / Fake Warrant / UPI QR Vision:** Upload or paste (`Ctrl+V` / `Cmd+V`) screenshots of fake CBI/Police arrest notices, WhatsApp threats, or UPI screens (`openai/gpt-4.1` Vision OCR + spoofing analysis).
- **60-Second Cooling-Off Shield Timer:** Automatically starts on `HIGH_RISK` and `SUSPICIOUS` alerts to break artificial scam countdowns.
- **Live Follow-Up Rebuttal Coach (`/api/rebuttal`):** When a scammer escalates mid-call (*"police van is coming in 15 minutes"*), the user taps or types the threat and gets an instant 10-second counter-truth + play-aloud reply script.
- **120-Second Emergency Freeze Protocol ("Already Clicked / Paid?"):** Concrete damage-containment playbooks for **Money/UPI Sent** (`1930` golden-hour lien freeze), **OTP/Link Clicked**, and **AnyDesk / `.apk` / `*401*` Call-Forwarding Hijack** (disconnect internet + dial `##002#`).
- **Parent Simple Mode + Play-Aloud Scripts:** Strips technical forensics down to oversized verdict, voice read-aloud (`speechSynthesis`), and speakerphone-ready refusal scripts.
- **Pause & Ask My Family (`/verify/:id`) + 1-Click `1930` Report:** Creates a live Cloudflare D1 WhatsApp check-in link so family can confirm *"Scam — Hang Up"* in real time, plus a formatted incident summary for `1930` / `cybercrime.gov.in`.
- **2-Minute Family Safe-Word Playbook (`/playbook`):** Helps families set a shared safe-word to defeat AI voice-cloning scams.

---

## 3. Coverage Across All Required Scam Vectors & False-Positive Guard
| Scam Vector | Detection & Interruption Mechanism |
| :--- | :--- |
| **Digital Arrest / Fake Police & CBI** | Detects isolation (*"keep camera on"*, *"do not hang up"*), agency spoofing, *"RBI safe account"* demands, and doctored warrant screenshots (`server/forensics.ts`, `server/ai.ts`). |
| **Fake Calls / AI Voice-Cloned Relatives** | Detects *"broken phone / new number + hospital emergency + don't tell Mom"* hooks; prompts Family Safe-Word challenge and direct callback (`PlaybookPage.tsx`, `server/ai.ts`). |
| **SMS & WhatsApp Scams (inc. Hinglish)** | Understands English and Hinglish threat patterns (e.g. *"kisi ko mat batana"*, *"turant paise bhejo"*), returning clear English guidance (`server/ai.ts`). |
| **KYC & Bank Scams** | Flags urgency/account-freeze hooks, `.xyz`/`.top`/lookalike domains, and displays Verified Official Bank domains & toll-free numbers (`server/forensics.ts`). |
| **Courier / Parcel & `*401*` Call-Forwarding** | Catches FedEx/DHL/India Post/Customs drugs hooks and `*401*` / `*21*` call-forwarding hijacks (`server/forensics.ts`). |
| **Job & Investment Offer Scams** | Flags upfront registration/laptop deposits, Telegram YouTube-liking prepaid tasks, and `.apk` sideloading (`server/forensics.ts`, `server/ai.ts`). |
| **Fake Websites & Ads** | Performs live DNS-over-HTTPS resolution (`cloudflare-dns.com/dns-query`), brand impersonation checks, and risky TLD scoring (`server/forensics.ts`). |
| **Pressure & Urgency + Benign Accuracy** | Calibrated against legitimate everyday prompts (e.g. Uber/delivery doorstep ride PINs and genuine bank debit SMS score `0–15 LIKELY_SAFE` with tailored checklists). |

---

## 4. Technical Architecture
```mermaid
flowchart LR
  U["User (Mic / Audio / Screenshot / 2-Tap / URL)"] --> FE["React 18 + Vite + Tailwind (Cloudflare Static Assets)"]
  FE -->|POST /api/transcribe| TR["OpenAI gpt-4o-transcribe / whisper-1"]
  FE -->|POST /api/analyze| API["Hono Edge API (Cloudflare Workers)"]
  API --> FOR["Deterministic 5-Axis Hook + Live DoH DNS + Official Bank Matcher"]
  API --> VIS["OpenAI gpt-4.1 Vision (Screenshots / Fake Warrants / QR)"]
  FOR --> FUSION["Hybrid Risk Fusion + OpenAI gpt-4.1 / Workers AI Fallback"]
  RAG["RAG Threat Intelligence (server/scamDataset.ts: 29 Scam & Safe Baselines)"] --> FOR
  RAG --> FUSION
  VIS --> FUSION
  FUSION --> D1[("Cloudflare D1 SQLite: scam_checks & family_verifications")]
  FE -->|POST /api/rebuttal| REB["In-Call Follow-Up Rebuttal Coach (gpt-4.1)"]
  FE -->|POST /api/family-checks| D1
```

---

## 5. Local Development & Deployment
```bash
npm install
npm run db:migrate:local
npm run build
npm run worker:dev
```

Production deployment on Cloudflare Workers:
```bash
npx wrangler login
npx wrangler d1 create fraud-shield-db
npx wrangler d1 execute fraud-shield-db --remote --file=./drizzle/migrations/0000_initial.sql
npx wrangler secret put OPENAI_API_KEY
npm run build
npx wrangler deploy
```
