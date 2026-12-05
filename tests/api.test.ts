import assert from 'node:assert/strict';
import test from 'node:test';
import app from '../server/index';
import type { Env } from '../server/types';

function createMockEnv(): Env {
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
            const [id, user_label, claimed_identity, scam_category, risk_score, risk_level, safe_word_hint, summary, red_flags_json, created_at] =
              boundArgs;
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
  };
}

test('GET /api/health returns security headers and dbReady=true', async () => {
  const env = createMockEnv();
  const res = await app.request('/api/health', { method: 'GET' }, env);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  const body = (await res.json()) as { ok: boolean; dbReady: boolean };
  assert.equal(body.ok, true);
  assert.equal(body.dbReady, true);
});

test('POST /api/analyze rejects empty payload with 400 and unsupported image with 400', async () => {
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
  assert.equal(emptyRes.status, 400);

  const badImgRes = await app.request(
    '/api/analyze',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'check', imageDataUrl: 'data:text/plain;base64,SGVsbG8=' }),
    },
    env,
  );
  assert.equal(badImgRes.status, 400);
});

test('POST /api/analyze detects Digital Arrest scam and passes legit Uber OTP', async () => {
  const env = createMockEnv();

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
  assert.equal(scamRes.status, 200);
  const scamBody = (await scamRes.json()) as { riskLevel: string; riskScore: number };
  assert.equal(scamBody.riskLevel, 'HIGH_RISK');
  assert.ok(scamBody.riskScore >= 70);

  const uberRes = await app.request(
    '/api/analyze',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Hello I am your Uber driver outside your gate. Kindly share your Uber ride OTP to confirm the ride.',
        mode: 'call',
      }),
    },
    env,
  );
  assert.equal(uberRes.status, 200);
  const uberBody = (await uberRes.json()) as { riskLevel: string; riskScore: number };
  assert.equal(uberBody.riskLevel, 'LIKELY_SAFE');
  assert.ok(uberBody.riskScore <= 15);
});

test('POST /api/family-checks creates, fetches, and updates live verification state', async () => {
  const env = createMockEnv();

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
  assert.equal(createRes.status, 201);
  const created = (await createRes.json()) as { record: { id: string; status: string } };
  assert.equal(created.record.status, 'pending');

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
  assert.equal(respondRes.status, 200);

  const getRes = await app.request(`/api/family-checks/${created.record.id}`, { method: 'GET' }, env);
  assert.equal(getRes.status, 200);
  const fetched = (await getRes.json()) as { record: { status: string; responderName: string } };
  assert.equal(fetched.record.status, 'confirmed_scam');
  assert.equal(fetched.record.responderName, 'Abhishek');
});

test('POST /api/rebuttal validates input and returns counter-response', async () => {
  const env = createMockEnv();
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
  assert.equal(res.status, 200);
  const data = (await res.json()) as { realityTruth: string; sayNow: string; nextAction: string };
  assert.ok(data.realityTruth.length > 10);
  assert.ok(data.sayNow.length > 10);
});
