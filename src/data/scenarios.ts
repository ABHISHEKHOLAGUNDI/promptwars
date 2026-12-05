import type { AnalyzeMode } from '../types';

export interface ScamScenario {
  id: string;
  title: string;
  badge: string;
  mode: AnalyzeMode;
  text: string;
  url?: string;
}

export const SCAM_SCENARIOS: ScamScenario[] = [
  {
    id: 'digital-arrest',
    title: 'Digital Arrest / CBI Video Call',
    badge: 'High Threat',
    mode: 'call',
    text: 'This is Inspector Vikram from Mumbai Cyber Crime Cell and CBI. Your Aadhaar is linked to a money laundering parcel. You are under Digital Arrest. Do not hang up, keep your camera on, do not tell anyone in your family, and transfer Rs. 85,000 to the RBI verification safe account within 30 minutes or an arrest warrant will be executed.',
  },
  {
    id: 'bank-kyc',
    title: 'SBI KYC Freeze SMS',
    badge: 'Phishing Link',
    mode: 'message',
    text: 'Dear Customer, your SBI YONO account will be blocked today due to expired PAN KYC. Update immediately within 2 hours at https://sbi-kyc-update-verify.xyz or share OTP with support.',
    url: 'https://sbi-kyc-update-verify.xyz',
  },
  {
    id: 'voice-clone',
    title: 'AI Voice-Clone Relative',
    badge: 'Voice Clone',
    mode: 'call',
    text: "Papa it's me, my phone is broken so I'm calling from a friend's number. I just had a minor bike accident and need Rs. 18,000 urgent on UPI right now for hospital release. Please don't tell Mom yet, she will panic.",
  },
  {
    id: 'courier-customs',
    title: 'FedEx / Customs Drugs Parcel',
    badge: 'Authority Hook',
    mode: 'call',
    text: 'Your FedEx international parcel to Taiwan was seized by Customs with illegal drugs and passports inside. Stay on the line while I connect you to Narcotics Control Bureau officer for immediate Aadhaar verification.',
  },
  {
    id: 'job-task',
    title: 'Telegram Prepaid Job Trap',
    badge: 'Job Scam',
    mode: 'upi',
    text: 'Earn Rs. 3,500 daily part-time job by liking YouTube videos! Join our Telegram task group and pay a Rs. 1,000 refundable registration fee via UPI or install salary-portal.apk to unlock guaranteed profit.',
  },
  {
    id: 'meesho-cod',
    title: 'Fake Meesho COD & QR Scam',
    badge: 'E-Commerce QR',
    mode: 'message',
    text: '*Arriving Today* : Your Meesho order with AWB: VL0086278617688 is out for delivery.\n\nPay *Rs. 575.0* via UPI by scanning the QR code on the rider app.\n\nFor any assistance, you can contact the delivery agent at: 7875914433',
  },
  {
    id: 'blinkit-qr',
    title: 'Blinkit / UPI QR Refund Trap',
    badge: 'QR Refund',
    mode: 'call',
    text: 'Hi sir, Blinkit customer support here. Your double payment refund of Rs. 480 failed. Scan this QR code and enter your UPI PIN right now to receive the instant refund.',
  },
  {
    id: 'safe-bank',
    title: 'Genuine Bank Alert (Safe Test)',
    badge: 'Low Risk Control',
    mode: 'message',
    text: 'Your A/c XX4821 is debited for INR 450.00 at Metro Rail on 05-12-2026. Available balance is INR 12,410.20. Never share OTP or PIN with anyone. If not done by you, call official customer care on the back of your card.',
  },
  {
    id: 'safe-uber',
    title: 'Legit Uber Ride PIN (Safe Test)',
    badge: 'Low Risk Control',
    mode: 'call',
    text: 'Hello, I am your Uber driver waiting outside your gate. Kindly share your 4-digit Uber ride OTP to start the trip.',
  },
];
