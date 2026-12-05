import { describe, expect, it } from 'vitest';
import app from '../server/index';
import type { Env } from '../server/types';

function createMockEnv(overrides?: Partial<Env>): Env {
  const familyRows = new Map<string, Record<string, unknown>>();
  const checkRows: Record<string, unknown>[] = [];

  const mockDb = {
    prepare(sql: string) {
      let boundArgs: unknown[] = [];
      return {
        bind(...args: unknown[]) {
          boundArgs = args;
          return this;
        },
        async first<T>() {
          if (sql.includes('SELECT 1')) return { ok: 1 } as T;
          if (sql.includes('FROM family_verifications WHERE id = ?')) {
            return (familyRows.get(String(boundArgs[0])) as T | undefined) ?? null;
          }
          if (sql.includes('FROM scam_checks')) {
            return {
              totalChecks: checkRows.length,
              highRiskStopped: checkRows.filter((r) => r.riskLevel === 'HIGH_RISK').length,
              suspiciousFlagged: checkRows.filter((r) => r.riskLevel === 'SUSPICIOUS').length,
            } as T;
          }
          return null;
        },
        async all() {
          return { results: [] };
        },
        async run() {
          if (sql.startsWith('INSERT INTO scam_checks')) {
            checkRows.push({
              id: boundArgs[0],
              riskLevel: boundArgs[4],
            });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith('INSERT INTO family_verifications')) {
            const [
              id,
              user_label,
              claimed_identity,
              scam_category,
              risk_score,
              risk_level,
              safe_word_hint,
              summary,
              red_flags_json,
              created_at,
            ] = boundArgs;
            familyRows.set(String(id), {
              id,
              user_label,
              claimed_identity,
              scam_category,
              risk_score,
              risk_level,
              safe_word_hint,
              summary,
              red_flags_json,
              status: 'pending',
              responder_name: null,
              responder_note: null,
              created_at,
              responded_at: null,
            });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith('UPDATE family_verifications')) {
            const [status, responder_name, responder_note, responded_at, id] = boundArgs;
            const existing = familyRows.get(String(id));
            if (!existing) return { meta: { changes: 0 } };
            existing.status = status;
            existing.responder_name = responder_name;
            existing.responder_note = responder_note;
            existing.responded_at = responded_at;
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        },
      };
    },
  } as unknown as D1Database;

  return {
    DB: mockDb,
    ASSETS: { fetch: async () => new Response('ok', { status: 200 }) } as unknown as Fetcher,
    ...overrides,
  };
}

describe('Hono Worker API Integration', () => {
  it('GET /api/health returns 200 with security headers and dbReady=true', async () => {
    const res = await app.request('/api/health', { method: 'GET' }, createMockEnv());
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    const body = (await res.json()) as { ok: boolean; dbReady: boolean };
    expect(body.ok).toBe(true);
    expect(body.dbReady).toBe(true);
  });

  it('GET /api/official-channels returns 200 and Cache-Control header', async () => {
    const res = await app.request('/api/official-channels', { method: 'GET' }, createMockEnv());
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, max-age=300');
    const body = (await res.json()) as { channels: Array<{ entity: string }> };
    expect(body.channels.length).toBeGreaterThanOrEqual(8);
  });

  it('POST /api/analyze rejects empty payload and invalid image format with 400', async () => {
    const env = createMockEnv();
    const emptyRes = await app.request(
      '/api/analyze',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: '', mode: 'call' }),
      },
      env,
    );
    expect(emptyRes.status).toBe(400);
    const emptyJson = (await emptyRes.json()) as { error?: string };
    expect(typeof emptyJson.error).toBe('string');

    const badImgRes = await app.request(
      '/api/analyze',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'check', imageDataUrl: 'data:text/plain;base64,SGVsbG8=' }),
      },
      env,
    );
    expect(badImgRes.status).toBe(400);
  });

  it('POST /api/analyze returns full schema and falls back accurately when LLM is unavailable', async () => {
    const env = createMockEnv(); // No OPENAI_API_KEY and no Workers AI binding -> deterministic + RAG fallback
    const scamRes = await app.request(
      '/api/analyze',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: 'CBI officer here. You are under Digital Arrest. Do not hang up and transfer Rs 50,000 to RBI safe account in 20 minutes.',
          mode: 'call',
        }),
      },
      env,
    );
    expect(scamRes.status).toBe(200);
    const scamBody = (await scamRes.json()) as {
      riskLevel: string;
      riskScore: number;
      tactics: unknown[];
      verifyChecklist: string[];
      aiPowered: boolean;
    };
    expect(scamBody.riskLevel).toBe('HIGH_RISK');
    expect(scamBody.riskScore).toBeGreaterThanOrEqual(70);
    expect(scamBody.tactics.length).toBe(5);
    expect(scamBody.verifyChecklist.length).toBeGreaterThanOrEqual(2);
    expect(scamBody.aiPowered).toBe(false);
  });

  it('GET /api/family-checks/:id returns 404 for unknown ID and persists valid lifecycle', async () => {
    const env = createMockEnv();
    const missingRes = await app.request('/api/family-checks/fam_missing', { method: 'GET' }, env);
    expect(missingRes.status).toBe(404);

    const createRes = await app.request(
      '/api/family-checks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userLabel: 'Dad',
          claimedIdentity: 'CBI Officer',
          scamCategory: 'Digital Arrest / Fake Police & CBI',
          riskScore: 95,
          riskLevel: 'HIGH_RISK',
          summary: 'Fake Digital Arrest video call',
          redFlags: ['Do not hang up'],
        }),
      },
      env,
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { record: { id: string; status: string } };
    expect(created.record.status).toBe('pending');

    const respondRes = await app.request(
      `/api/family-checks/${created.record.id}/respond`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'confirmed_scam',
          responderName: 'Abhishek',
          responderNote: 'Hang up immediately!',
        }),
      },
      env,
    );
    expect(respondRes.status).toBe(200);

    const getRes = await app.request(`/api/family-checks/${created.record.id}`, { method: 'GET' }, env);
    expect(getRes.status).toBe(200);
    const fetched = (await getRes.json()) as { record: { status: string; responderName: string } };
    expect(fetched.record.status).toBe('confirmed_scam');
    expect(fetched.record.responderName).toBe('Abhishek');
  });

  it('POST /api/rebuttal validates input and returns fallback counter-response', async () => {
    const env = createMockEnv();
    const badRes = await app.request(
      '/api/rebuttal',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scamCategory: 'x', originalSummary: 'y', scammerFollowUp: '' }),
      },
      env,
    );
    expect(badRes.status).toBe(400);

    const res = await app.request(
      '/api/rebuttal',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scamCategory: 'Digital Arrest',
          originalSummary: 'Fake CBI call',
          scammerFollowUp: 'Police van is coming in 15 minutes',
        }),
      },
      env,
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as { realityTruth: string; sayNow: string; nextAction: string };
    expect(data.realityTruth.length).toBeGreaterThan(10);
    expect(data.sayNow.length).toBeGreaterThan(10);
    expect(data.nextAction.length).toBeGreaterThan(10);
  });
});
