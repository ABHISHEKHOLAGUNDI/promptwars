import type { ForensicDraft } from './forensics';
import type { Env } from './types';

interface AiEnrichment {
  calmSummary: string;
  whyItIsATrap: string[];
  actionSteps: string[];
  sayThisScripts: string[];
  scoreAdjustment: number;
  aiModel: string;
}

const WORKERS_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct';

function parseJsonObject(raw: string): Record<string, unknown> | null {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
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

export async function enrichWithWorkersAi(
  env: Env,
  userText: string,
  draft: ForensicDraft,
): Promise<AiEnrichment | null> {
  if (!env.AI) return null;

  const systemPrompt = [
    'You are PauseFirst AI, a calm fraud-shield assistant protecting panicked everyday users (especially elderly parents, students, and job seekers) from scams.',
    'Respond ONLY with valid JSON containing keys:',
    '"calmSummary" (1-2 calm reassuring plain-English sentences),',
    '"whyItIsATrap" (array of 2-4 concise plain-English bullet strings explaining the specific hook or red flags),',
    '"actionSteps" (array of 3 clear immediate step strings),',
    '"sayThisScripts" (array of 1-2 short firm sentences the user can read aloud or reply),',
    '"scoreAdjustment" (integer between -8 and +12 based on contextual nuance).',
    'Never tell a user to share an OTP, PIN, remote screen access, or transfer money to a "safe account".',
  ].join(' ');

  const userPrompt = JSON.stringify({
    text: userText.slice(0, 1200),
    detectedCategory: draft.scamCategory,
    baselineRiskScore: draft.riskScore,
    baselineFlags: draft.whyItIsATrap.slice(0, 5),
    urlFlags: draft.urlInspections.map((u) => ({
      hostname: u.hostname,
      flags: u.riskFlags,
      dnsStatus: u.dnsStatus,
    })),
  });

  try {
    const response = (await Promise.race([
      env.AI.run(WORKERS_AI_MODEL as keyof AiModels, {
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 450,
        temperature: 0.2,
      }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('AI timeout')), 5500)),
    ])) as { response?: string };

    const rawText = typeof response?.response === 'string' ? response.response : '';
    const parsed = parseJsonObject(rawText);
    if (!parsed) return null;

    const rawAdj = typeof parsed.scoreAdjustment === 'number' ? Math.round(parsed.scoreAdjustment) : 0;
    const scoreAdjustment = Math.max(-8, Math.min(12, rawAdj));

    return {
      calmSummary:
        typeof parsed.calmSummary === 'string' && parsed.calmSummary.trim().length > 12
          ? parsed.calmSummary.trim()
          : draft.calmSummary,
      whyItIsATrap: toStringArray(parsed.whyItIsATrap, draft.whyItIsATrap, 4),
      actionSteps: toStringArray(parsed.actionSteps, draft.actionSteps, 3),
      sayThisScripts: toStringArray(parsed.sayThisScripts, draft.sayThisScripts, 2),
      scoreAdjustment,
      aiModel: WORKERS_AI_MODEL,
    };
  } catch {
    return null;
  }
}
