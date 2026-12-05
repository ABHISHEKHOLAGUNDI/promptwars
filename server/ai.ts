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

const OPENAI_MODEL = 'gpt-4o-mini';
const WORKERS_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct';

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
  maxPositiveAdjust = 12,
): AiEnrichment | null {
  if (!parsed) return null;
  const rawAdj = typeof parsed.scoreAdjustment === 'number' ? Math.round(parsed.scoreAdjustment) : 0;
  const scoreAdjustment = Math.max(-8, Math.min(maxPositiveAdjust, rawAdj));

  return {
    calmSummary:
      typeof parsed.calmSummary === 'string' && parsed.calmSummary.trim().length > 12
        ? parsed.calmSummary.trim()
        : draft.calmSummary,
    whyItIsATrap: toStringArray(parsed.whyItIsATrap, draft.whyItIsATrap, 5),
    actionSteps: toStringArray(parsed.actionSteps, draft.actionSteps, 3),
    sayThisScripts: toStringArray(parsed.sayThisScripts, draft.sayThisScripts, 2),
    scoreAdjustment,
    aiModel,
  };
}

/**
 * Inspects an uploaded scam screenshot, fake warrant, SMS image, or UPI QR prompt
 * using OpenAI Vision and returns extracted text, URLs, and visual red flags.
 */
export async function inspectScreenshotWithOpenAi(
  env: Env,
  imageDataUrl: string,
  userNote?: string,
): Promise<VisionInspection | null> {
  if (!env.OPENAI_API_KEY) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        temperature: 0.1,
        max_tokens: 650,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'You are PauseFirst Vision, a fraud forensics OCR & visual scam detector.',
              'Analyze the uploaded screenshot/photo (WhatsApp chat, SMS, fake police/CBI/RBI warrant, KYC alert, job letter, or UPI/QR payment screen).',
              'Return ONLY valid JSON with keys:',
              '"extractedText": string (accurate transcription of all visible text, numbers, UPI IDs, sender names, and deadlines),',
              '"detectedUrls": string[] (any URLs, domains, or .apk links visible in the image),',
              '"visualRedFlags": string[] (up to 4 concise plain-English red flags if any scam/spoofing cues appear, e.g., fake police/RBI seal, UPI collect PIN-to-receive trick, mismatched sender handle, artificial urgency/countdown; empty array [] if clearly benign).',
            ].join(' '),
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: userNote?.trim()
                  ? `User context: ${userNote.trim().slice(0, 600)}. Extract all text, links, and visual scam cues.`
                  : 'Extract all text, links, UPI prompts, and visual scam cues from this image.',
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

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const parsed = parseJsonObject(data.choices?.[0]?.message?.content);
    if (!parsed) return null;

    const extractedText =
      typeof parsed.extractedText === 'string' ? parsed.extractedText.trim().slice(0, 2500) : '';
    const detectedUrls = toStringArray(parsed.detectedUrls, [], 5);
    const visualRedFlags = toStringArray(parsed.visualRedFlags, [], 4);

    return {
      extractedText,
      detectedUrls,
      visualRedFlags,
      model: `openai/${OPENAI_MODEL}`,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function runOpenAiEnrichment(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  draft: ForensicDraft,
  hasImageFindings: boolean,
): Promise<AiEnrichment | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        temperature: 0.2,
        max_tokens: 500,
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
    return normalizeEnrichment(parsed, draft, `openai/${OPENAI_MODEL}`, hasImageFindings ? 28 : 12);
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
 * Generates calm plain-English scam coaching via OpenAI (primary) with Cloudflare Workers AI fallback.
 */
export async function enrichWithWorkersAi(
  env: Env,
  userText: string,
  draft: ForensicDraft,
  imageFindings: string[] = [],
): Promise<AiEnrichment | null> {
  const systemPrompt = [
    'You are PauseFirst AI, a calm fraud-shield assistant protecting panicked everyday users (especially elderly parents, students, and job seekers) from scams.',
    'Respond ONLY with valid JSON containing keys:',
    '"calmSummary" (1-2 calm reassuring plain-English sentences),',
    '"whyItIsATrap" (array of 2-3 concise plain-English bullet strings; if baselineRiskScore < 28 and there are no imageFindings/urlFlags, instead list 2 calm observations explaining why no scam hook was found and what normal verification looks like—do NOT invent fake red flags on legitimate bank alerts),',
    '"actionSteps" (array of 3 clear immediate step strings),',
    '"sayThisScripts" (array of 1-2 short firm sentences the user can read aloud or reply),',
    '"scoreAdjustment" (integer between -8 and +12, or up to +25 if imageFindings clearly reveal a scam).',
    'Never tell a user to share an OTP, PIN, remote screen access, or transfer money to a "safe account".',
  ].join(' ');

  const userPrompt = JSON.stringify({
    text: userText.slice(0, 1600),
    detectedCategory: draft.scamCategory,
    baselineRiskScore: draft.riskScore,
    baselineFlags: draft.whyItIsATrap.slice(0, 5),
    imageFindings,
    urlFlags: draft.urlInspections.map((u) => ({
      hostname: u.hostname,
      flags: u.riskFlags,
      dnsStatus: u.dnsStatus,
    })),
  });

  if (env.OPENAI_API_KEY) {
    const openAiResult = await runOpenAiEnrichment(
      env.OPENAI_API_KEY,
      systemPrompt,
      userPrompt,
      draft,
      imageFindings.length > 0,
    );
    if (openAiResult) return openAiResult;
  }

  if (env.AI) {
    const workersAiResult = await runWorkersAiEnrichment(env.AI, systemPrompt, userPrompt, draft);
    if (workersAiResult) return workersAiResult;
  }

  return null;
}

/**
 * Transcribes an uploaded call recording or WhatsApp voice note using OpenAI Whisper.
 */
export async function transcribeAudioWithOpenAi(
  env: Env,
  audioFile: File,
): Promise<{ text: string; model: string } | null> {
  if (!env.OPENAI_API_KEY) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    const form = new FormData();
    form.append('file', audioFile, audioFile.name || 'voice-note.webm');
    form.append('model', 'whisper-1');
    form.append('language', 'en');

    const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: form,
    });

    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string };
    const text = typeof data.text === 'string' ? data.text.trim() : '';
    if (!text) return null;
    return { text, model: 'openai/whisper-1' };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
