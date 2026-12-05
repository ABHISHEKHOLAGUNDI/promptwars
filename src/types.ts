export type AnalyzeMode = 'call' | 'message' | 'link' | 'upi';
export type RiskLevel = 'HIGH_RISK' | 'SUSPICIOUS' | 'LIKELY_SAFE';

export interface TacticScore {
  id: 'urgency' | 'secrecy' | 'authority' | 'coercion' | 'emotional';
  label: string;
  description: string;
  score: number;
  matches: string[];
}

export interface UrlInspection {
  url: string;
  hostname: string;
  isOfficialAllowlisted: boolean;
  riskFlags: string[];
  dnsStatus: 'resolved' | 'nxdomain_or_unregistered' | 'lookup_skipped';
  dnsRecords: string[];
  riskPoints: number;
}

export interface HelplineItem {
  label: string;
  value: string;
  note: string;
}

export interface OfficialReference {
  entity: string;
  officialDomain: string;
  officialHelpline: string;
  verificationRule: string;
}

export interface MatchedThreatPattern {
  id: string;
  title: string;
  category: string;
  expectedLevel: RiskLevel;
  similarity: number;
  matchedTerms: string[];
}

export interface AnalysisResult {
  checkId: string;
  mode: AnalyzeMode;
  scamCategory: string;
  riskScore: number;
  riskLevel: RiskLevel;
  headline: string;
  calmSummary: string;
  whyItIsATrap: string[];
  realityCheck: string;
  actionSteps: string[];
  sayThisScripts: string[];
  verifyChecklist?: string[];
  tactics: TacticScore[];
  urlInspections: UrlInspection[];
  officialMatches: OfficialReference[];
  matchedPatterns?: MatchedThreatPattern[];
  helplines: HelplineItem[];
  aiPowered: boolean;
  aiModel: string | null;
  extractedText?: string | null;
  imageFindings?: string[];
  analyzedAt: string;
}

export interface FamilyVerificationRecord {
  id: string;
  userLabel: string;
  claimedIdentity: string;
  scamCategory: string;
  riskScore: number;
  riskLevel: RiskLevel;
  safeWordHint: string | null;
  summary: string;
  redFlags: string[];
  status: 'pending' | 'confirmed_scam' | 'marked_safe';
  responderName: string | null;
  responderNote: string | null;
  createdAt: string;
  respondedAt: string | null;
}

export interface StatsResponse {
  totalChecks: number;
  highRiskStopped: number;
  suspiciousFlagged: number;
  topCategories: { category: string; count: number }[];
  recentChecks: {
    id: string;
    mode: AnalyzeMode;
    scamCategory: string;
    riskScore: number;
    riskLevel: RiskLevel;
    createdAt: string;
  }[];
}
