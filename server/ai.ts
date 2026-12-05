import type { ForensicDraft } from './forensics';
import type { Env } from './types';

export interface AiEnrichment {
  calmSummary: string;
  whyItIsATrap: string[];
  actionSteps: string[];
  sayThisScripts: string[];
  scoreAdjustment: number;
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
You are PauseFirst AI, an expert real-time fraud-interruption specialist protecting scared, rushed, non-tech-savvy people (elderly parents, first-time smartphone users, students, job seekers).

CORE SCAM PLAYBOOKS TO RECOGNIZE WITH HIGH PRECISION:
1. Digital Arrest / Fake Police, CBI, ED, NCB, TRAI, RBI:
   - Fraudsters claim Aadhaar/SIM/parcel is tied to drugs or money laundering, threaten immediate arrest warrants, force victims to stay on WhatsApp/Skype video calls ("keep camera on", "do not hang up", "do not tell family"), and demand transfers to a fake "RBI safe account" or "escrow verification account".
   - Law & reality: Digital Arrest does NOT exist. Police, CBI, RBI, and Courts NEVER conduct video-call trials or demand money to prove innocence.
2. AI Voice-Clone / Relative Emergency:
   - Caller mimics a child/relative from an unknown/"friend's" number ("phone broke", "bike accident", "hospital release"), begs for instant UPI, and urges secrecy ("don't tell Mom/Dad").
   - Reality: Always hang up, ask the family Safe-Word, and call the relative's saved phone number directly.
3. Bank KYC / Account Freeze / Utility Disconnection:
   - Fake urgency ("SBI YONO blocked today", "electricity cut tonight"), shortened or lookalike domains (.xyz, .top, .click), or requests for OTP/CVV/AnyDesk/TeamViewer/.apk downloads.
4. UPI Collect / QR Code PIN-to-Receive Trap:
   - Claims you must enter your UPI PIN or scan a QR code to RECEIVE a refund, prize, OLX payment, or advance. Reality: Entering a UPI PIN ONLY sends money out.
5. Courier / Customs Parcel & Prepaid Job / Telegram Task Scams:
   - Seized FedEx/DHL/India Post parcel escalated to fake Customs/NCB, or part-time YouTube/Telegram tasks requiring refundable registration fees or .apk installs.
6. Legitimate Informational Alerts (CRITICAL FALSE-POSITIVE GUARD):
   - Real bank debit/credit alerts (e.g., "A/c XX4821 debited for INR 450.00... Never share OTP or PIN with anyone") have NO coercion, NO third-party phishing link, and NO secrecy demand. Never invent red flags for benign alerts.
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

function normalizeEnrichment(
  parsed: Record<string, unknown> | null,
  draft: ForensicDraft,
  aiModel: string,
  maxPositiveAdjust = 15,
): AiEnrichment | null {
  if (!parsed) return null;
  const rawAdj = typeof parsed.scoreAdjustment === 'number' ? Math.round(parsed.scoreAdjustment) : 0;
  const scoreAdjustment = Math.max(-10, Math.min(maxPositiveAdjust, rawAdj));

  return {
    calmSummary:
      typeof parsed.calmSummary === 'string' && parsed.calmSummary.trim().length > 12
        ? parsed.calmSummary.trim()
        : draft.calmSummary,
    whyItIsATrap: toStringArray(parsed.whyItIsATrap, draft.whyItIsATrap, 4),
    actionSteps: toStringArray(parsed.actionSteps, draft.actionSteps, 3),
    sayThisScripts: toStringArray(parsed.sayThisScripts, draft.sayThisScripts, 2),
    scoreAdjustment,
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
              content: `${FRAUD_DOMAIN_KNOWLEDGE}\n\nTASK: You are analyzing an uploaded screenshot/photo (WhatsApp chat, SMS, fake police/CBI/RBI warrant, KYC alert, job letter, or UPI/QR payment screen). Return ONLY valid JSON with keys: "extractedText" (verbatim visible text, numbers, UPI IDs, sender handles, and deadlines), "detectedUrls" (string[] of any URLs/domains/.apk visible), "visualRedFlags" (string[] of up to 4 concise plain-English scam/spoofing cues such as doctored government seals, fake Digital Arrest letterhead, UPI collect PIN-to-receive tricks, or mismatched sender handles; [] if benign).`,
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
  hasImageFindings: boolean,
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
        temperature: 0.15,
        max_tokens: 550,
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
    return normalizeEnrichment(parsed, draft, `openai/${model}`, hasImageFindings ? 30 : 15);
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
        max_tokens: 500,
        temperature: 0.2,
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
 * Generates calm, plain-English scam coaching via OpenAI GPT-4.1 (primary),
 * GPT-4.1-mini (fast fallback), and Cloudflare Workers AI (edge fallback).
 */
export async function enrichWithWorkersAi(
  env: Env,
  userText: string,
  draft: ForensicDraft,
  imageFindings: string[] = [],
): Promise<AiEnrichment | null> {
  const systemPrompt = `${FRAUD_DOMAIN_KNOWLEDGE}

Respond ONLY with valid JSON containing keys:
- "calmSummary": 1-2 calm, reassuring plain-English sentences telling the user clearly whether to stop/hang up or if it looks safe.
- "whyItIsATrap": array of 2-3 concise plain-English strings. If baselineRiskScore < 28 and there are no imageFindings/urlFlags, list 2 calm observations confirming no scam hook was found (never invent fake red flags on legitimate alerts).
- "actionSteps": array of 3 immediate, practical step strings for right now.
- "sayThisScripts": array of 1-2 short, firm sentences the user can read aloud on speakerphone or reply before hanging up.
- "scoreAdjustment": integer between -10 and +15 (or up to +30 if imageFindings clearly expose a scam).`;

  const userPrompt = JSON.stringify({
    text: userText.slice(0, 1800),
    detectedCategory: draft.scamCategory,
    baselineRiskScore: draft.riskScore,
    baselineFlags: draft.whyItIsATrap.slice(0, 5),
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
        imageFindings.length > 0,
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
 * with Whisper-1 fallback.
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
      form.append('language', 'en');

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
