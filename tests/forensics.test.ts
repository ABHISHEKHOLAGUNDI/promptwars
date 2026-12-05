import assert from 'node:assert/strict';
import test from 'node:test';
import { redactSensitiveText, runForensicAnalysis } from '../server/forensics';
import { retrieveThreatSignatures } from '../server/scamDataset';

test('detects Digital Arrest CBI video-call isolation hook as HIGH_RISK', async () => {
  const result = await runForensicAnalysis(
    'This is Inspector Vikram from CBI Cyber Crime Cell. You are under Digital Arrest. Do not hang up, keep camera on, and transfer Rs 85,000 to RBI safe account within 30 minutes.',
    'call',
  );
  assert.equal(result.riskLevel, 'HIGH_RISK');
  assert.ok(result.riskScore >= 70);
  assert.ok(result.officialMatches.some((m) => m.entity.includes('Police / CBI')));
});

test('detects Meesho / Valmo unsolicited COD & UPI QR delivery scam as HIGH_RISK', async () => {
  const result = await runForensicAnalysis(
    '*Arriving Today* : Your Meesho order with AWB: VL0086278617688 is out for delivery. Pay *Rs. 575.0* via UPI by scanning the QR code on the rider app. For any assistance, contact the delivery agent at: 7875914433',
    'message',
  );
  assert.equal(result.riskLevel, 'HIGH_RISK');
  assert.ok(result.riskScore >= 70);
  assert.ok(result.officialMatches.some((m) => m.entity.includes('Meesho')));
});

test('detects Blinkit refund QR / UPI PIN trap as HIGH_RISK', async () => {
  const result = await runForensicAnalysis(
    'Hi sir, Blinkit customer support here. Your double payment refund of Rs 480 failed. Scan this QR code and enter your UPI PIN to receive instant refund.',
    'call',
  );
  assert.equal(result.riskLevel, 'HIGH_RISK');
  assert.ok(result.riskScore >= 70);
});

test('detects *401* call-forwarding delivery hijack as HIGH_RISK', async () => {
  const result = await runForensicAnalysis(
    'Amazon delivery agent here, address incomplete. Dial *401*9876543210# right now to reschedule parcel.',
    'call',
  );
  assert.equal(result.riskLevel, 'HIGH_RISK');
  assert.ok(result.riskScore >= 60);
});

test('detects malicious .apk wedding invitation & BESCOM utility scams', async () => {
  const apkRes = await runForensicAnalysis(
    'Namaste, please download and open WeddingInvitation.apk to see our family marriage card!',
    'message',
  );
  assert.equal(apkRes.riskLevel, 'HIGH_RISK');

  const powerRes = await runForensicAnalysis(
    'Dear consumer, your BESCOM electricity power will be disconnected tonight at 9:30 PM because last month bill was not updated. Immediately contact officer 9123456789.',
    'message',
  );
  assert.equal(powerRes.riskLevel, 'HIGH_RISK');
});

test('detects AI voice-clone relative emergency and Hinglish CBI scams', async () => {
  const voiceRes = await runForensicAnalysis(
    "Papa my phone broke so calling from friend's number. Had a bike accident, need Rs 18,000 urgent on UPI for hospital, please don't tell Mom yet.",
    'call',
  );
  assert.equal(voiceRes.riskLevel, 'HIGH_RISK');

  const hinglishRes = await runForensicAnalysis(
    'Sir aapka FedEx parcel Mumbai customs mein pakda gaya hai, kisi ko mat batana aur turant Rs 45,000 paise bhejo warna account band ho jayega.',
    'call',
  );
  assert.equal(hinglishRes.riskLevel, 'HIGH_RISK');
});

test('avoids false positives on legitimate Uber ride PIN, bank debit SMS, and login OTP', async () => {
  const uberRes = await runForensicAnalysis(
    'Hello I am your Uber driver waiting outside your gate. Kindly share your 4-digit Uber ride OTP to confirm the ride.',
    'call',
  );
  assert.equal(uberRes.riskLevel, 'LIKELY_SAFE');
  assert.ok(uberRes.riskScore <= 15);

  const bankRes = await runForensicAnalysis(
    'Your A/c XX4821 is debited for INR 450.00 at Metro Rail on 05-12-2026. Available balance is INR 12,410.20. Never share OTP or PIN with anyone.',
    'message',
  );
  assert.equal(bankRes.riskLevel, 'LIKELY_SAFE');
  assert.ok(bankRes.riskScore <= 15);

  const otpRes = await runForensicAnalysis(
    '849201 is your OTP for HDFC NetBanking login valid for 5 minutes. Requested by you. Do not share this OTP with anyone.',
    'message',
  );
  assert.equal(otpRes.riskLevel, 'LIKELY_SAFE');
  assert.ok(otpRes.riskScore <= 15);
});

test('redacts sensitive 10-16 digit numbers before database persistence', () => {
  const redacted = redactSensitiveText('Call agent at 9876543210 or A/c 123456789012');
  assert.equal(redacted.includes('9876543210'), false);
  assert.equal(redacted.includes('123456789012'), false);
  assert.ok(redacted.includes('••••'));
});

test('retrieves relevant RAG threat signatures ranked by similarity', () => {
  const matches = retrieveThreatSignatures(
    'Your Meesho order with AWB VL0086278617688 is out for delivery. Pay Rs 575 via UPI by scanning QR.',
  );
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].signature.id, 'sig-ecommerce-cod-qr');
  assert.equal(matches[0].signature.expectedLevel, 'HIGH_RISK');
});
