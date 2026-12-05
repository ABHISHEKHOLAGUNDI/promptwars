import { describe, expect, it } from 'vitest';
import {
  detectOfficialReferences,
  extractCandidateUrls,
  isAllowlistedDomain,
} from '../server/forensics';
import { getFreezeProtocol, routeEmergencyProtocolFromText } from '../src/data/safetyProtocols';

describe('URL Extraction, Official Domains & 120s Emergency Freeze Protocols', () => {
  it('extracts explicit and inline URLs while stripping trailing punctuation', () => {
    const urls = extractCandidateUrls(
      'Update KYC at https://sbi-kyc-update.xyz, or visit bit.ly/claim-now!',
      'flipkart-prize.top',
    );
    expect(urls).toContain('https://flipkart-prize.top');
    expect(urls).toContain('https://sbi-kyc-update.xyz');
    expect(urls).toContain('https://bit.ly/claim-now');
  });

  it('distinguishes official allowlisted domains from lookalike subdomains/typos', () => {
    expect(isAllowlistedDomain('sbi.co.in')).toBe(true);
    expect(isAllowlistedDomain('retail.onlinesbi.sbi')).toBe(true);
    expect(isAllowlistedDomain('www.hdfcbank.com')).toBe(true);

    expect(isAllowlistedDomain('sbi-kyc-update.xyz')).toBe(false);
    expect(isAllowlistedDomain('sbi.co.in.verify-account.top')).toBe(false);
  });

  it('matches official bank, logistics, and agency references cleanly', () => {
    const refs = detectOfficialReferences('Meesho order out for delivery, contact CBI or SBI');
    const entities = refs.map((r) => r.entity);
    expect(entities.some((e) => e.includes('Meesho'))).toBe(true);
    expect(entities.some((e) => e.includes('SBI'))).toBe(true);
    expect(entities.some((e) => e.includes('Police / CBI'))).toBe(true);
  });

  it('routes Emergency Freeze Protocols accurately for UPI sent, OTP shared, and *401* hijacks', () => {
    const money = getFreezeProtocol('money_sent');
    expect(money.primaryHelpline).toBe('1930');
    expect(money.requiresOfflineDisconnect).toBe(false);
    expect(money.steps[0]).toContain('1930');

    const remote = getFreezeProtocol('remote_app');
    expect(remote.requiresOfflineDisconnect).toBe(true);
    expect(remote.ussdResetCode).toBe('##002#');
    expect(remote.steps.some((s) => s.includes('##002#'))).toBe(true);

    expect(routeEmergencyProtocolFromText('I dialed *401*9876543210# and installed AnyDesk').id).toBe(
      'remote_app',
    );
    expect(routeEmergencyProtocolFromText('I already paid Rs 5000 via UPI').id).toBe('money_sent');
    expect(routeEmergencyProtocolFromText('I shared my card OTP on a link').id).toBe('otp_shared');
  });
});
