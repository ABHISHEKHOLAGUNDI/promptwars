import { describe, expect, it } from 'vitest';
import { redactSensitiveText, runForensicAnalysis } from '../server/forensics';
import { retrieveThreatSignatures } from '../server/scamDataset';

describe('RAG Threat Engine & Forensic Calibration', () => {
  describe('High-Risk Indian Scam Vectors', () => {
    it('flags Digital Arrest / Fake CBI video-call isolation hook', async () => {
      const res = await runForensicAnalysis(
        'This is Inspector Vikram from CBI Cyber Crime Cell. You are under Digital Arrest. Do not hang up, keep camera on, and transfer Rs 85,000 to RBI safe account within 30 minutes.',
        'call',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
      expect(res.riskScore).toBeGreaterThanOrEqual(75);
      expect(res.officialMatches.some((m) => m.entity.includes('Police / CBI'))).toBe(true);
    });

    it('flags TRAI telecom SIM disconnection threat', async () => {
      const res = await runForensicAnalysis(
        'Automated notice from TRAI Telecom: All numbers on your Aadhaar will be disconnected in 2 hours due to illegal harassment. Press 9 for Mumbai Cyber Police.',
        'call',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
      expect(res.matchedPatterns.some((p) => p.id === 'sig-trai-sim-block')).toBe(true);
    });

    it('flags Meesho / Valmo unsolicited COD & UPI QR delivery scam', async () => {
      const res = await runForensicAnalysis(
        '*Arriving Today* : Your Meesho order with AWB: VL0086278617688 is out for delivery. Pay *Rs. 575.0* via UPI by scanning the QR code on the rider app. Contact delivery agent at: 7875914433',
        'message',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
      expect(res.riskScore).toBeGreaterThanOrEqual(75);
      expect(res.officialMatches.some((m) => m.entity.includes('Meesho'))).toBe(true);
    });

    it('flags Blinkit / Zepto quick-commerce QR refund trap', async () => {
      const res = await runForensicAnalysis(
        'Hi sir, Blinkit customer support here. Your double payment refund of Rs 480 failed. Scan this QR code and enter your UPI PIN to receive instant refund.',
        'call',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
      expect(res.riskScore).toBeGreaterThanOrEqual(75);
    });

    it('flags Amazon / Flipkart lucky draw scratch-card processing fee scam', async () => {
      const res = await runForensicAnalysis(
        'Congratulations! Your Amazon & Flipkart order won a Rs 5,000 scratch card lucky draw. Pay Rs 99 processing fee via UPI or call 9811223344 today.',
        'message',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
    });

    it('flags *401* call-forwarding delivery hijack', async () => {
      const res = await runForensicAnalysis(
        'Amazon delivery agent here, address incomplete. Dial *401*9876543210# right now to reschedule parcel.',
        'call',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
      expect(res.matchedPatterns.some((p) => p.id === 'sig-call-forwarding-401')).toBe(true);
    });

    it('flags AI voice-cloned relative emergency calling from friend number', async () => {
      const res = await runForensicAnalysis(
        "Papa my phone broke so calling from friend's number. Had a bike accident, need Rs 18,000 urgent on UPI for hospital, please don't tell Mom yet.",
        'call',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
      expect(res.matchedPatterns.some((p) => p.id === 'sig-voice-clone-relative')).toBe(true);
    });

    it('flags malicious .apk wedding invitation and e-challan files', async () => {
      const wedding = await runForensicAnalysis(
        'Namaste, please download and open WeddingInvitation.apk to see our family marriage card!',
        'message',
      );
      expect(wedding.riskLevel).toBe('HIGH_RISK');

      const challan = await runForensicAnalysis(
        'RTO Traffic Notice: Download echallan-verify.apk and install immediately to view penalty.',
        'message',
      );
      expect(challan.riskLevel).toBe('HIGH_RISK');
    });

    it('flags BESCOM electricity power-cut tonight scam', async () => {
      const res = await runForensicAnalysis(
        'Dear consumer, your BESCOM electricity power will be disconnected tonight at 9:30 PM because last month bill was not updated. Immediately contact officer 9123456789.',
        'message',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
    });

    it('flags credit card reward points expiry phishing link', async () => {
      const res = await runForensicAnalysis(
        'Your HDFC credit card reward points worth Rs 8,450 are expiring tonight. Redeem at https://hdfc-points-redeem.xyz immediately.',
        'message',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
      expect(res.urlInspections[0]?.riskFlags.length).toBeGreaterThan(0);
    });

    it('flags OLX buyer QR code PIN-to-receive scam', async () => {
      const res = await runForensicAnalysis(
        'Hi I am Army officer buying your sofa on OLX. Scan this QR code and enter UPI PIN to receive Rs 1 advance first.',
        'upi',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
    });

    it('flags Telegram prepaid YouTube-liking task job trap', async () => {
      const res = await runForensicAnalysis(
        'Earn Rs 3500 daily part-time job liking YouTube videos! Join our Telegram task group and pay Rs 1000 refundable VIP task deposit.',
        'upi',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
    });

    it('flags SEBI / IPO / USDT crypto guaranteed profit group', async () => {
      const res = await runForensicAnalysis(
        'Join our SEBI VIP IPO & USDT block deal WhatsApp group for guaranteed 200% profit! Pay 10% withdrawal tax to unlock profits.',
        'upi',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
    });

    it('flags Hinglish courier/CBI urgency and secrecy threat', async () => {
      const res = await runForensicAnalysis(
        'Sir aapka FedEx parcel Mumbai customs mein pakda gaya hai, kisi ko mat batana aur turant Rs 45,000 paise bhejo warna account band ho jayega.',
        'call',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
      expect(res.matchedPatterns.some((p) => p.id === 'sig-hinglish-cbi-courier')).toBe(true);
    });

    it('flags AnyDesk / TeamViewer screen-sharing coercion', async () => {
      const res = await runForensicAnalysis(
        'Bank support here: install AnyDesk from Play Store and share your 9 digit code so we can update KYC.',
        'call',
      );
      expect(res.riskLevel).toBe('HIGH_RISK');
    });
  });

  describe('False-Positive Calibration (Legitimate Messages)', () => {
    it('passes legitimate Uber driver ride-start PIN safely', async () => {
      const res = await runForensicAnalysis(
        'Hello I am your Uber driver waiting outside your gate. Kindly share your 4-digit Uber ride OTP to confirm the ride.',
        'call',
      );
      expect(res.riskLevel).toBe('LIKELY_SAFE');
      expect(res.riskScore).toBeLessThanOrEqual(15);
    });

    it('passes genuine bank debit SMS with anti-OTP disclaimer safely', async () => {
      const res = await runForensicAnalysis(
        'Your A/c XX4821 is debited for INR 450.00 at Metro Rail on 05-12-2026. Available balance is INR 12,410.20. Never share OTP or PIN with anyone.',
        'message',
      );
      expect(res.riskLevel).toBe('LIKELY_SAFE');
      expect(res.riskScore).toBeLessThanOrEqual(15);
    });

    it('passes genuine login OTP SMS notice safely', async () => {
      const res = await runForensicAnalysis(
        '849201 is your OTP for HDFC NetBanking login valid for 5 minutes. Requested by you. Do not share this OTP with anyone.',
        'message',
      );
      expect(res.riskLevel).toBe('LIKELY_SAFE');
      expect(res.riskScore).toBeLessThanOrEqual(15);
    });

    it('passes standard non-fee delivery status update without payment/phone traps', async () => {
      const res = await runForensicAnalysis(
        'Your package has been delivered at the front reception desk. Track inside your official app.',
        'message',
      );
      expect(res.riskLevel).toBe('LIKELY_SAFE');
    });

    it('passes legitimate zero-fee job interview scheduling invite', async () => {
      const res = await runForensicAnalysis(
        'Hi Abhishek, our hiring team reviewed your resume and would like to schedule your technical interview on Google Meet this Thursday. Please share your availability. No fees required.',
        'message',
      );
      expect(res.riskLevel).toBe('LIKELY_SAFE');
      expect(res.riskScore).toBeLessThanOrEqual(15);
    });
  });

  describe('Edge Cases & Input Resilience', () => {
    it('handles empty and whitespace-only strings without crashing', async () => {
      const empty = await runForensicAnalysis('', 'message');
      expect(empty.riskLevel).toBe('LIKELY_SAFE');
      expect(retrieveThreatSignatures('   \n\t  ')).toEqual([]);
    });

    it('handles 10,000-character input safely and redacts long digit sequences', async () => {
      const longNoise = 'hello world '.repeat(850);
      const res = await runForensicAnalysis(longNoise, 'message');
      expect(res.riskScore).toBeGreaterThanOrEqual(0);

      const redacted = redactSensitiveText('Call agent at 9876543210 or A/c 123456789012');
      expect(redacted.includes('9876543210')).toBe(false);
      expect(redacted.includes('123456789012')).toBe(false);
      expect(redacted).toContain('••••');
    });

    it('handles malformed URLs and special characters gracefully', async () => {
      const res = await runForensicAnalysis(
        'Check :::://broken-url?? & emojis 🚨💸 ### @@@',
        'link',
        'http://192.168.1.55/login',
      );
      expect(res.urlInspections[0]?.riskFlags.some((f) => f.includes('Direct IP'))).toBe(true);
    });

    it('ranks closest RAG threat signatures by similarity descending', () => {
      const matches = retrieveThreatSignatures(
        'Your Meesho order with AWB VL0086278617688 is out for delivery. Pay Rs 575 via UPI by scanning QR.',
      );
      expect(matches.length).toBeGreaterThanOrEqual(1);
      expect(matches[0].signature.id).toBe('sig-ecommerce-cod-qr');
      expect(matches[0].signature.expectedLevel).toBe('HIGH_RISK');
    });
  });
});
