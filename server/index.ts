import { Hono } from 'hono';
import { z } from 'zod';
import {
  enrichWithWorkersAi,
  generateFollowUpRebuttal,
  inspectScreenshotWithOpenAi,
  transcribeAudioWithOpenAi,
} from './ai';
import {
  OFFICIAL_REFERENCES,
  redactSensitiveText,
  runForensicAnalysis,
} from './forensics';
import type { AnalysisResult, Env, FamilyVerificationRecord, RiskLevel } from './types';

const app = new Hono<{ Bindings: Env }>();

const ANALYSIS_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_ANALYSIS_CACHE_ENTRIES = 100;
const analysisCache = new Map<string, { result: AnalysisResult; expiresAt: number }>();

app.use('*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('Permissions-Policy', 'camera=(), geolocation=()');
});

const analyzeSchema = z
  .object({
    text: z.string().trim().max(4000).optional().default(''),
    mode: z.enum(['call', 'message', 'link', 'upi']).default('message'),
    url: z.string().trim().max(500).optional(),
    imageDataUrl: z
      .string()
      .max(4_000_000, 'Screenshot is too large (max ~3MB).')
      .regex(
        /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i,
        'Unsupported image format. Please upload a PNG, JPG, or WebP screenshot.',
      )
      .optional(),
  })
  .refine(
    (data) => data.text.length >= 3 || (data.url?.length ?? 0) >= 4 || Boolean(data.imageDataUrl),
    { message: 'Please enter a message, a suspicious link, or upload a screenshot to check.' },
  );

const createFamilyCheckSchema = z.object({
  userLabel: z.string().trim().min(1).max(60).default('Family Member'),
  claimedIdentity: z.string().trim().min(1).max(100).default('Unknown Caller / Sender'),
  scamCategory: z.string().trim().min(1).max(100),
  riskScore: z.number().int().min(0).max(100),
  riskLevel: z.enum(['HIGH_RISK', 'SUSPICIOUS', 'LIKELY_SAFE']),
  safeWordHint: z.string().trim().max(120).optional(),
  summary: z.string().trim().min(1).max(500),
  redFlags: z.array(z.string().trim().max(240)).max(6).default([]),
});

const respondFamilyCheckSchema = z.object({
  status: z.enum(['confirmed_scam', 'marked_safe']),
  responderName: z.string().trim().min(1).max(60).default('Trusted Contact'),
  responderNote: z.string().trim().max(300).optional(),
});

function createShortId(prefix: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

function computeRiskLevel(score: number): RiskLevel {
  if (score >= 60) return 'HIGH_RISK';
  if (score >= 28) return 'SUSPICIOUS';
  return 'LIKELY_SAFE';
}

/**
 * Health check endpoint reporting D1 database readiness and active AI provider status.
 */
app.get('/api/health', async (c) => {
  let dbReady = false;
  try {
    await c.env.DB.prepare('SELECT 1 AS ok').first();
    dbReady = true;
  } catch (err) {
    console.error('Health check DB probe failed:', err);
    dbReady = false;
  }

  return c.json({
    ok: true,
    service: 'pausefirst-fraud-shield',
    dbReady,
    aiAvailable: Boolean(c.env.OPENAI_API_KEY || c.env.AI),
    aiProvider: c.env.OPENAI_API_KEY ? 'openai/gpt-4.1' : c.env.AI ? 'workers-ai' : null,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Returns the verified directory of official bank, agency, and e-commerce contacts with edge caching.
 */
app.get('/api/official-channels', (c) => {
  c.header('Cache-Control', 'public, max-age=300');
  return c.json({
    channels: OFFICIAL_REFERENCES.map((entry) => entry.ref),
  });
});

/**
 * Transcribes uploaded call recordings or WhatsApp voice notes using OpenAI audio models.
 */
app.post('/api/transcribe', async (c) => {
  const form = await c.req.formData().catch(() => null);
  const file = form?.get('audio');
  if (!(file instanceof File)) {
    return c.json({ error: 'Please upload an audio clip or voice note.' }, 400);
  }
  if (file.size > 8 * 1024 * 1024) {
    return c.json({ error: 'Audio clip is too large (max 8MB).' }, 400);
  }

  const transcript = await transcribeAudioWithOpenAi(c.env, file);
  if (!transcript) {
    return c.json(
      { error: 'Unable to transcribe this audio clip. You can paste what the caller said instead.' },
      502,
    );
  }

  return c.json(transcript);
});

/**
 * Runs hybrid Stage 02 scam analysis combining 5-axis forensics, RAG matching, DNS checks, and GPT-4.1.
 */
app.post('/api/analyze', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = analyzeSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid analysis request.' },
      400,
    );
  }

  const { text, mode, url, imageDataUrl } = parsed.data;
  const cacheKey = !imageDataUrl
    ? `${mode}:${url ?? ''}:${text.toLowerCase().replace(/\s+/g, ' ').trim()}`
    : null;
  if (cacheKey) {
    const cached = analysisCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return c.json({
        ...cached.result,
        checkId: createShortId('chk'),
        analyzedAt: new Date().toISOString(),
      });
    }
  }

  const checkId = createShortId('chk');
  const analyzedAt = new Date().toISOString();

  const vision = imageDataUrl ? await inspectScreenshotWithOpenAi(c.env, imageDataUrl, text) : null;
  const combinedText = [text, vision?.extractedText ?? '', ...(vision?.detectedUrls ?? [])]
    .filter((part) => part.trim().length > 0)
    .join('\n')
    .trim();
  const effectiveText = combinedText || `Check this ${mode} submission`;
  const effectiveUrl = url || vision?.detectedUrls[0];

  const draft = await runForensicAnalysis(effectiveText, mode, effectiveUrl);
  const imageFindings = vision?.visualRedFlags ?? [];
  const aiEnrichment = await enrichWithWorkersAi(c.env, effectiveText, draft, imageFindings);

  // Guardrail: enforce HIGH_RISK floor only when deterministic rules saw unmistakable URL phishing,
  // multi-axis coercion, or a strong HIGH_RISK threat-signature RAG match
  const hasHardPhishingUrl = draft.urlInspections.some((u) => u.riskPoints >= 45);
  const activeHookCount = draft.tactics.filter((t) => t.score > 0).length;
  const hasStrongRagScam = draft.matchedPatterns.some(
    (p) => p.expectedLevel === 'HIGH_RISK' && p.similarity >= 0.55,
  );
  const hardHighRiskFloor =
    hasHardPhishingUrl || (draft.riskScore >= 60 && activeHookCount >= 2) || hasStrongRagScam ? 65 : 0;

  const adjustedScore = aiEnrichment
    ? Math.max(hardHighRiskFloor, aiEnrichment.riskScore)
    : draft.riskScore;

  const riskLevel = computeRiskLevel(adjustedScore);
  const scamCategory = aiEnrichment?.scamCategory ?? draft.scamCategory;
  const headline =
    riskLevel === 'HIGH_RISK'
      ? `STOP — ${scamCategory} Detected`
      : riskLevel === 'SUSPICIOUS'
        ? `PAUSE & VERIFY — ${scamCategory}`
        : scamCategory === 'Likely Safe / Informational' || /legitimate|safe|ride|delivery|genuine/i.test(scamCategory)
          ? `Low Scam Risk — ${scamCategory}`
          : 'Low Scam Risk — Still Verify Independently';

  const mergedWhy = Array.from(
    new Set([...imageFindings, ...(aiEnrichment?.whyItIsATrap ?? draft.whyItIsATrap)]),
  ).slice(0, 6);

  const result: AnalysisResult = {
    checkId,
    mode,
    scamCategory,
    riskScore: adjustedScore,
    riskLevel,
    headline,
    calmSummary: aiEnrichment?.calmSummary ?? draft.calmSummary,
    whyItIsATrap: mergedWhy,
    realityCheck: aiEnrichment?.realityCheck ?? draft.realityCheck,
    actionSteps: aiEnrichment?.actionSteps ?? draft.actionSteps,
    sayThisScripts: aiEnrichment?.sayThisScripts ?? draft.sayThisScripts,
    verifyChecklist: aiEnrichment?.verifyChecklist ?? draft.verifyChecklist,
    tactics: draft.tactics,
    urlInspections: draft.urlInspections,
    officialMatches: draft.officialMatches,
    matchedPatterns: draft.matchedPatterns,
    helplines: draft.helplines,
    aiPowered: Boolean(aiEnrichment || vision),
    aiModel: aiEnrichment?.aiModel ?? vision?.model ?? null,
    extractedText: vision?.extractedText || null,
    imageFindings,
    analyzedAt,
  };

  try {
    await c.env.DB.prepare(
      `INSERT INTO scam_checks (
        id, mode, scam_category, risk_score, risk_level, summary, tactics_json, redacted_preview, ai_powered, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        checkId,
        mode,
        result.scamCategory,
        result.riskScore,
        result.riskLevel,
        result.calmSummary,
        JSON.stringify(result.tactics.filter((t) => t.score > 0).map((t) => t.label)),
        redactSensitiveText(effectiveText),
        result.aiPowered ? 1 : 0,
        analyzedAt,
      )
      .run();
  } catch (err) {
    console.error('Non-fatal D1 insert failed for scam_checks:', err);
  }

  if (cacheKey && result.aiPowered) {
    if (analysisCache.size >= MAX_ANALYSIS_CACHE_ENTRIES) {
      const oldest = analysisCache.keys().next().value;
      if (oldest) analysisCache.delete(oldest);
    }
    analysisCache.set(cacheKey, { result, expiresAt: Date.now() + ANALYSIS_CACHE_TTL_MS });
  }

  return c.json(result);
});

/**
 * Generates an instant in-call rebuttal when a scammer escalates threats mid-conversation.
 */
app.post('/api/rebuttal', async (c) => {
  const body = await c.req.json().catch(() => null);
  const schema = z.object({
    scamCategory: z.string().trim().min(2).max(120),
    originalSummary: z.string().trim().min(2).max(600),
    scammerFollowUp: z.string().trim().min(2).max(600),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Please enter what the caller just said.' }, 400);
  }

  const rebuttal = await generateFollowUpRebuttal(
    c.env,
    parsed.data.scamCategory,
    parsed.data.originalSummary,
    parsed.data.scammerFollowUp,
  );

  if (!rebuttal) {
    return c.json({
      realityTruth:
        'Scammers always escalate fear when you hesitate. Legitimate officials never forbid you from hanging up.',
      sayNow: 'I am ending this call now and verifying directly through official channels.',
      nextAction: 'Hang up immediately and contact a family member or dial 1930.',
      model: 'fallback-rule',
    });
  }

  return c.json(rebuttal);
});

app.post('/api/family-checks', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = createFamilyCheckSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid family verification payload.' }, 400);
  }

  const id = createShortId('fam');
  const createdAt = new Date().toISOString();
  const data = parsed.data;

  try {
    await c.env.DB.prepare(
      `INSERT INTO family_verifications (
        id, user_label, claimed_identity, scam_category, risk_score, risk_level,
        safe_word_hint, summary, red_flags_json, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
    )
      .bind(
        id,
        data.userLabel,
        data.claimedIdentity,
        data.scamCategory,
        data.riskScore,
        data.riskLevel,
        data.safeWordHint ?? null,
        data.summary,
        JSON.stringify(data.redFlags),
        createdAt,
      )
      .run();
  } catch {
    return c.json({ error: 'Database unavailable for family verification.' }, 503);
  }

  const record: FamilyVerificationRecord = {
    id,
    userLabel: data.userLabel,
    claimedIdentity: data.claimedIdentity,
    scamCategory: data.scamCategory,
    riskScore: data.riskScore,
    riskLevel: data.riskLevel,
    safeWordHint: data.safeWordHint ?? null,
    summary: data.summary,
    redFlags: data.redFlags,
    status: 'pending',
    responderName: null,
    responderNote: null,
    createdAt,
    respondedAt: null,
  };

  return c.json({ record, verifyPath: `/verify/${id}` }, 201);
});

app.get('/api/family-checks/:id', async (c) => {
  const id = c.req.param('id');
  try {
    const row = await c.env.DB.prepare('SELECT * FROM family_verifications WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();

    if (!row) {
      return c.json({ error: 'Verification check-in not found.' }, 404);
    }

    let redFlags: string[] = [];
    try {
      redFlags = JSON.parse(String(row.red_flags_json ?? '[]')) as string[];
    } catch {
      redFlags = [];
    }

    const record: FamilyVerificationRecord = {
      id: String(row.id),
      userLabel: String(row.user_label),
      claimedIdentity: String(row.claimed_identity),
      scamCategory: String(row.scam_category),
      riskScore: Number(row.risk_score),
      riskLevel: row.risk_level as RiskLevel,
      safeWordHint: row.safe_word_hint ? String(row.safe_word_hint) : null,
      summary: String(row.summary),
      redFlags,
      status: row.status as FamilyVerificationRecord['status'],
      responderName: row.responder_name ? String(row.responder_name) : null,
      responderNote: row.responder_note ? String(row.responder_note) : null,
      createdAt: String(row.created_at),
      respondedAt: row.responded_at ? String(row.responded_at) : null,
    };

    return c.json({ record });
  } catch {
    return c.json({ error: 'Unable to load family verification.' }, 503);
  }
});

app.post('/api/family-checks/:id/respond', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = respondFamilyCheckSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid response.' }, 400);
  }

  const respondedAt = new Date().toISOString();
  const { status, responderName, responderNote } = parsed.data;

  try {
    const update = await c.env.DB.prepare(
      `UPDATE family_verifications
       SET status = ?, responder_name = ?, responder_note = ?, responded_at = ?
       WHERE id = ?`,
    )
      .bind(status, responderName, responderNote ?? null, respondedAt, id)
      .run();

    if ((update.meta?.changes ?? 0) === 0) {
      return c.json({ error: 'Verification check-in not found.' }, 404);
    }

    return c.json({ ok: true, id, status, responderName, responderNote: responderNote ?? null, respondedAt });
  } catch {
    return c.json({ error: 'Failed to save family response.' }, 503);
  }
});

app.get('/api/stats', async (c) => {
  try {
    const totals = await c.env.DB.prepare(
      `SELECT
        COUNT(*) AS totalChecks,
        SUM(CASE WHEN risk_level = 'HIGH_RISK' THEN 1 ELSE 0 END) AS highRiskStopped,
        SUM(CASE WHEN risk_level = 'SUSPICIOUS' THEN 1 ELSE 0 END) AS suspiciousFlagged
       FROM scam_checks`,
    ).first<{ totalChecks: number; highRiskStopped: number | null; suspiciousFlagged: number | null }>();

    const categories = await c.env.DB.prepare(
      `SELECT scam_category AS category, COUNT(*) AS count
       FROM scam_checks
       GROUP BY scam_category
       ORDER BY count DESC
       LIMIT 5`,
    ).all<{ category: string; count: number }>();

    const recent = await c.env.DB.prepare(
      `SELECT id, mode, scam_category AS scamCategory, risk_score AS riskScore, risk_level AS riskLevel, created_at AS createdAt
       FROM scam_checks
       ORDER BY created_at DESC
       LIMIT 6`,
    ).all();

    return c.json({
      totalChecks: Number(totals?.totalChecks ?? 0),
      highRiskStopped: Number(totals?.highRiskStopped ?? 0),
      suspiciousFlagged: Number(totals?.suspiciousFlagged ?? 0),
      topCategories: categories.results ?? [],
      recentChecks: recent.results ?? [],
    });
  } catch {
    return c.json({
      totalChecks: 0,
      highRiskStopped: 0,
      suspiciousFlagged: 0,
      topCategories: [],
      recentChecks: [],
    });
  }
});

app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.notFound();
});

export default app;
