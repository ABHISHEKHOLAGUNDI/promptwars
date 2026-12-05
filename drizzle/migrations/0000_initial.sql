CREATE TABLE IF NOT EXISTS scam_checks (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL,
  scam_category TEXT NOT NULL,
  risk_score INTEGER NOT NULL,
  risk_level TEXT NOT NULL,
  summary TEXT NOT NULL,
  tactics_json TEXT NOT NULL,
  redacted_preview TEXT NOT NULL,
  ai_powered INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scam_checks_created ON scam_checks(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scam_checks_category ON scam_checks(scam_category);

CREATE TABLE IF NOT EXISTS family_verifications (
  id TEXT PRIMARY KEY,
  user_label TEXT NOT NULL,
  claimed_identity TEXT NOT NULL,
  scam_category TEXT NOT NULL,
  risk_score INTEGER NOT NULL,
  risk_level TEXT NOT NULL,
  safe_word_hint TEXT,
  summary TEXT NOT NULL,
  red_flags_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  responder_name TEXT,
  responder_note TEXT,
  created_at TEXT NOT NULL,
  responded_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_family_verifications_status ON family_verifications(status);
