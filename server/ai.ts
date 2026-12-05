import type { ForensicDraft } from './forensics';
import type { Env, RiskLevel } from './types';

export interface AiEnrichment {
  scamCategory: string;
  riskScore: number;
  riskLevel: RiskLevel;
  calmSummary: string;
  realityCheck: string;
  whyItIsATrap: string[];
  actionSteps: string[];
  sayThisScripts: string[];
  verifyChecklist: string[];
  aiModel: string;
}

export interface VisionInspection {
  extractedText: string;
  detectedUrls: string[];
  visualRedFlags: string[];
  model: string;
}

const PRIMARY_OPENAI_MODEL = 'gpt-4.1';
const FAST_OPENAI_MODEL = 'gpt-4.1-mini';
const WORKERS_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct';

const FRAUD_DOMAIN_KNOWLEDGE = `
You are PauseFirst AI, a precision real-time fraud-interruption specialist protecting scared, rushed, non-tech-savvy people (elderly parents, first-time smartphone users, students, job seekers).
Always respond in clear, calm, simple ENGLISH (even if the input contains Hinglish, Hindi, or regional Indian terms).

HIGH-PRECISION SCAM VS. LEGITIMATE CALIBRATION (FOLLOW STRICTLY):

--- HIGH_RISK SCAMS (riskScore 70-99) ---
1. Digital Arrest / Fake Police, CBI, ED, NCB, TRAI, RBI:
   - Claims Aadhaar/SIM/parcel is linked to drugs/laundering, threatens arrest warrant, demands staying on WhatsApp/Skype video ("keep camera on", "do not hang up", "do not tell family"), or asks for "RBI safe account / escrow" transfer.
2. AI Voice-Clone / Relative Emergency:
   - Claims to be child/relative from a new/"friend's" number after an accident/arrest/broken phone, begs for urgent UPI, urges secrecy ("don't tell Mom/Dad").
3. Bank KYC / Utility Disconnect / Call-Forwarding (*401*) / Remote Access:
   - Threatens account/SIM/electricity cut today, links to non-official domains (.xyz, .top, .click), or asks to install AnyDesk/TeamViewer/.apk or dial *401* / *21* call-forwarding codes.
4. UPI Collect / QR PIN-to-Receive Trap:
   - Claims you must enter UPI PIN or scan a QR code to RECEIVE money, refund, cashback, or buyer payment.
5. Courier / Customs Drugs & Prepaid Job / Investment Scams:
   - Seized parcel escalated to fake NCB/CBI, or Telegram/YouTube-like tasks / fake HR offers asking for "refundable registration/security deposit" or guaranteed daily returns.
6. E-Commerce, Quick-Commerce & Fake COD / QR Delivery Scams (CRITICAL — ALWAYS HIGH_RISK 75-95):
   - Any WhatsApp/SMS claiming to be Meesho, Valmo (AWB VL...), Amazon, Flipkart, Myntra, Ajio, Delhivery, Shadowfax, Ekart, BlueDart, Blinkit, Zepto, Swiggy Instamart, BigBasket, or Zomato that asks you to PAY money (e.g., "Pay Rs. 575 via UPI by scanning QR code"), lists a personal 10-digit mobile number to call, pushes unsolicited COD parcels, or offers refunds/scratch cards/lucky draws/90%-off deals.
   - NEVER classify a delivery message asking for UPI/QR payment or listing a personal phone number as LIKELY_SAFE! Scammers send fake AWB alerts and unordered COD/QR requests to drain UPI accounts or trick callers into OTP/AnyDesk theft. Always instruct the user to verify the AWB and order ONLY inside the official app before paying a single rupee.
7. Hinglish / Regional Scams:
   - Phrases like "aapka parcel pakda gaya", "kisi ko mat batana", "turant paise bhejo", "account band ho jayega" with pressure/coercion -> classify accurately as HIGH_RISK in English.

--- LEGITIMATE / LOW RISK (riskScore 0-20, verdict LIKELY_SAFE) ---
8. Ride-Hailing In-Person PINs ONLY (Uber, Ola, Rapido):
   - "Hello I am your Uber driver, please share your Uber OTP to confirm/start the ride" — ONLY safe (score 0-15, LIKELY_SAFE) when there is NO money/UPI/QR demand, NO payment link, NO fee, NO *401* dial code, and NO unverified phone number!
   - Give practical advice: verify the car number plate matches your Uber app before sharing the 4-digit ride PIN.
9. Genuine Bank Transaction Alerts:
   - "A/c XX4821 debited for INR 450.00... Never share OTP or PIN with anyone." -> Score 0-10, LIKELY_SAFE. Never invent fake red flags.
10. Genuine Interview / Service Messages with NO fee, NO QR/payment demand, NO secrecy, and NO suspicious link -> Score 0-15, LIKELY_SAFE.
`.trim();

function parseJsonObject(raw: unknown): Record<string, unknown> | null {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function toStringArray(value: unknown, fallback: string[], max = 4): string[] {
  if (!Array.isArray(value)) return fallback;
  const cleaned = value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, max);
  return cleaned.length > 0 ? cleaned : fallback;
}

function normalizeRiskLevel(score: number, rawVerdict?: unknown): RiskLevel {
  if (rawVerdict === 'HIGH_RISK' || rawVerdict === 'SUSPICIOUS' || rawVerdict === 'LIKELY_SAFE') {
    // Keep score and label consistent
    if (rawVerdict === 'HIGH_RISK' && score >= 60) return 'HIGH_RISK';
    if (rawVerdict === 'LIKELY_SAFE' && score < 28) return 'LIKELY_SAFE';
  }
  if (score >= 60) return 'HIGH_RISK';
  if (score >= 28) return 'SUSPICIOUS';
  return 'LIKELY_SAFE';
}

function normalizeEnrichment(
  parsed: Record<string, unknown> | null,
  draft: ForensicDraft,
  aiModel: string,
): AiEnrichment | null {
  if (!parsed) return null;

  const rawScore =
    typeof parsed.riskScore === 'number' && Number.isFinite(parsed.riskScore)
      ? Math.round(parsed.riskScore)
      : draft.riskScore;
  const riskScore = Math.max(0, Math.min(99, rawScore));
  const riskLevel = normalizeRiskLevel(riskScore, parsed.verdict);

  const scamCategory =
    typeof parsed.scamCategory === 'string' && parsed.scamCategory.trim().length > 2
      ? parsed.scamCategory.trim()
      : riskLevel === 'LIKELY_SAFE'
        ? 'Legitimate Service / Safe'
        : draft.scamCategory;

  return {
    scamCategory,
    riskScore,
    riskLevel,
    calmSummary:
      typeof parsed.calmSummary === 'string' && parsed.calmSummary.trim().length > 12
        ? parsed.calmSummary.trim()
        : draft.calmSummary,
    realityCheck:
      typeof parsed.realityCheck === 'string' && parsed.realityCheck.trim().length > 12
        ? parsed.realityCheck.trim()
        : draft.realityCheck,
    whyItIsATrap: toStringArray(parsed.whyItIsATrap, draft.whyItIsATrap, 4),
    actionSteps: toStringArray(parsed.actionSteps, draft.actionSteps, 3),
    sayThisScripts: toStringArray(parsed.sayThisScripts, draft.sayThisScripts, 2),
    verifyChecklist: toStringArray(parsed.verifyChecklist, draft.verifyChecklist, 3),
    aiModel,
  };
}

/**
 * Inspects an uploaded scam screenshot, fake warrant, SMS image, or UPI QR prompt
 * using OpenAI GPT-4.1 Vision and returns extracted text, URLs, and visual red flags.
 */
export async function inspectScreenshotWithOpenAi(
  env: Env,
  imageDataUrl: string,
  userNote?: string,
): Promise<VisionInspection | null> {
  if (!env.OPENAI_API_KEY) return null;

  for (const model of [PRIMARY_OPENAI_MODEL, FAST_OPENAI_MODEL]) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 16000);

    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          max_tokens: 700,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: `${FRAUD_DOMAIN_KNOWLEDGE}\n\nTASK: Analyze the uploaded screenshot/photo (WhatsApp chat, SMS, fake police/CBI/RBI warrant, KYC alert, job letter, or UPI/QR payment screen). Return ONLY valid JSON with keys: "extractedText" (verbatim visible text, numbers, UPI IDs, sender handles, and deadlines), "detectedUrls" (string[] of any URLs/domains/.apk visible), "visualRedFlags" (string[] of up to 4 concise plain-English scam/spoofing cues such as doctored government seals, fake Digital Arrest letterhead, UPI collect PIN-to-receive tricks, or mismatched sender handles; [] if benign).`,
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: userNote?.trim()
                    ? `User note: ${userNote.trim().slice(0, 600)}. Extract all text, links, and visual scam cues.`
                    : 'Extract all visible text, URLs, UPI prompts, and visual spoofing cues from this image.',
                },
                {
                  type: 'image_url',
                  image_url: { url: imageDataUrl, detail: 'high' },
                },
              ],
            },
          ],
        }),
      });

      if (!res.ok) continue;
      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const parsed = parseJsonObject(data.choices?.[0]?.message?.content);
      if (!parsed) continue;

      return {
        extractedText:
          typeof parsed.extractedText === 'string' ? parsed.extractedText.trim().slice(0, 2500) : '',
        detectedUrls: toStringArray(parsed.detectedUrls, [], 5),
        visualRedFlags: toStringArray(parsed.visualRedFlags, [], 4),
        model: `openai/${model}`,
      };
    } catch {
      // Try next model
    } finally {
      clearTimeout(timeout);
    }
  }

  return null;
}

async function runOpenAiEnrichment(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  draft: ForensicDraft,
): Promise<AiEnrichment | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 650,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const parsed = parseJsonObject(data.choices?.[0]?.message?.content);
    return normalizeEnrichment(parsed, draft, `openai/${model}`);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function runWorkersAiEnrichment(
  ai: Ai,
  systemPrompt: string,
  userPrompt: string,
  draft: ForensicDraft,
): Promise<AiEnrichment | null> {
  try {
    const response = (await Promise.race([
      ai.run(WORKERS_AI_MODEL as keyof AiModels, {
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 550,
        temperature: 0.15,
      }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('AI timeout')), 8500)),
    ])) as { response?: unknown };

    const parsed = parseJsonObject(response?.response);
    return normalizeEnrichment(parsed, draft, WORKERS_AI_MODEL);
  } catch {
    return null;
  }
}

/**
 * Generates contextual scam classification, risk score, and calm coaching via OpenAI GPT-4.1
 * (primary), GPT-4.1-mini (fast fallback), and Cloudflare Workers AI (edge fallback).
 */
export async function enrichWithWorkersAi(
  env: Env,
  userText: string,
  draft: ForensicDraft,
  imageFindings: string[] = [],
): Promise<AiEnrichment | null> {
  const systemPrompt = `${FRAUD_DOMAIN_KNOWLEDGE}

Respond ONLY with valid JSON containing keys:
- "verdict": "HIGH_RISK" | "SUSPICIOUS" | "LIKELY_SAFE"
- "riskScore": integer 0-99 (0-20 for legitimate services/alerts/ride OTPs; 28-59 for ambiguous/suspicious; 60-99 for scams)
- "scamCategory": concise category name (e.g., "Digital Arrest / Fake Police & CBI", "AI Voice-Clone Relative Emergency", "Bank & KYC Phishing", "Legitimate Ride / Delivery PIN", "Genuine Bank Alert")
- "calmSummary": 1-2 calm, reassuring plain-English sentences tailored to the exact message.
- "realityCheck": 1-2 sentences stating the exact legal/official rule for this specific situation (e.g., for Uber OTP, explain ride PIN vs banking OTP; for Digital Arrest, explain no video-call arrest exists).
- "whyItIsATrap": array of 2-3 concise plain-English observations. If LIKELY_SAFE, state calmly why no scam coercion was found (do NOT invent red flags).
- "actionSteps": array of 3 immediate, practical step strings for right now.
- "sayThisScripts": array of 1-2 short, natural sentences the user can read aloud or reply.
- "verifyChecklist": array of 2-3 short yes/no safety checks the user can verify in 5 seconds (tailored to this exact situation).`;

  const userPrompt = JSON.stringify({
    text: userText.slice(0, 2000),
    heuristicCategory: draft.scamCategory,
    heuristicScore: draft.riskScore,
    heuristicFlags: draft.whyItIsATrap.slice(0, 5),
    matchedThreatSignatures: draft.matchedPatterns.map((p) => ({
      title: p.title,
      expectedLevel: p.expectedLevel,
      similarity: p.similarity,
      matchedTerms: p.matchedTerms,
    })),
    imageFindings,
    officialMatches: draft.officialMatches.map((m) => m.entity),
    urlFlags: draft.urlInspections.map((u) => ({
      hostname: u.hostname,
      flags: u.riskFlags,
      dnsStatus: u.dnsStatus,
    })),
  });

  if (env.OPENAI_API_KEY) {
    for (const model of [PRIMARY_OPENAI_MODEL, FAST_OPENAI_MODEL]) {
      const openAiResult = await runOpenAiEnrichment(
        env.OPENAI_API_KEY,
        model,
        systemPrompt,
        userPrompt,
        draft,
      );
      if (openAiResult) return openAiResult;
    }
  }

  if (env.AI) {
    const workersAiResult = await runWorkersAiEnrichment(env.AI, systemPrompt, userPrompt, draft);
    if (workersAiResult) return workersAiResult;
  }

  return null;
}

/**
 * Transcribes an uploaded call recording or WhatsApp voice note using OpenAI GPT-4o-Transcribe
 * with Whisper-1 fallback (supporting Indian English & Hinglish accents).
 */
export async function transcribeAudioWithOpenAi(
  env: Env,
  audioFile: File,
): Promise<{ text: string; model: string } | null> {
  if (!env.OPENAI_API_KEY) return null;

  for (const model of ['gpt-4o-transcribe', 'whisper-1']) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const form = new FormData();
      form.append('file', audioFile, audioFile.name || 'voice-note.webm');
      form.append('model', model);
      form.append(
        'prompt',
        'Transcribe clearly in Latin script, preserving terms like CBI, Aadhaar, UPI, OTP, KYC, SBI, Uber, AnyDesk, FedEx, and Digital Arrest.',
      );

      const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: form,
      });

      if (!res.ok) continue;
      const data = (await res.json()) as { text?: string };
      const text = typeof data.text === 'string' ? data.text.trim() : '';
      if (text) return { text, model: `openai/${model}` };
    } catch {
      // Try fallback model
    } finally {
      clearTimeout(timeout);
    }
  }

  return null;
}

/**
 * Provides an instant in-call counter-rebuttal when a scammer escalates pressure after the initial warning.
 */
export async function generateFollowUpRebuttal(
  env: Env,
  scamCategory: string,
  originalSummary: string,
  scammerFollowUp: string,
): Promise<{
  realityTruth: string;
  sayNow: string;
  nextAction: string;
  model: string;
} | null> {
  if (!env.OPENAI_API_KEY) return null;

  for (const model of [PRIMARY_OPENAI_MODEL, FAST_OPENAI_MODEL]) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.15,
          max_tokens: 320,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: `${FRAUD_DOMAIN_KNOWLEDGE}\n\nTASK: The user is STILL on the call/chat and the scammer just escalated with a new threat or excuse. Give an immediate 10-second calm counter-response in plain English. Return ONLY valid JSON with keys: "realityTruth" (1 crisp reassuring sentence exposing why this new threat is fake), "sayNow" (1 short firm sentence the user can read aloud right now), "nextAction" (1 immediate physical action like disconnecting or calling 1930).`,
            },
            {
              role: 'user',
              content: JSON.stringify({
                scamCategory,
                originalSummary,
                scammerFollowUp: scammerFollowUp.slice(0, 600),
              }),
            },
          ],
        }),
      });

      if (!res.ok) continue;
      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const parsed = parseJsonObject(data.choices?.[0]?.message?.content);
      if (!parsed) continue;

      return {
        realityTruth:
          typeof parsed.realityTruth === 'string' && parsed.realityTruth.trim()
            ? parsed.realityTruth.trim()
            : 'Real Police, CBI, and Banks never use threats or countdowns to block you from hanging up.',
        sayNow:
          typeof parsed.sayNow === 'string' && parsed.sayNow.trim()
            ? parsed.sayNow.trim()
            : 'I am disconnecting now and calling the official helpline directly. Goodbye.',
        nextAction:
          typeof parsed.nextAction === 'string' && parsed.nextAction.trim()
            ? parsed.nextAction.trim()
            : 'End the call immediately and dial 1930 or message your family.',
        model: `openai/${model}`,
      };
    } catch {
      // Try next model
    } finally {
      clearTimeout(timeout);
    }
  }

  return null;
}
