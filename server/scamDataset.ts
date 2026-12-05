import type { RiskLevel } from './types';

export interface ThreatSignature {
  id: string;
  category: string;
  expectedLevel: RiskLevel;
  minScore: number;
  maxScore: number;
  title: string;
  keywords: string[];
  phrases: string[];
  guidance: string;
}

/**
 * Curated RAG threat-intelligence dataset spanning all major Indian & global scam vectors
 * plus legitimate everyday communication baselines to minimize false positives.
 */
export const THREAT_DATASET: ThreatSignature[] = [
  // === 1. DIGITAL ARREST & GOVT IMPERSONATION ===
  {
    id: 'sig-digital-arrest-cbi',
    category: 'Digital Arrest / Fake Police & CBI',
    expectedLevel: 'HIGH_RISK',
    minScore: 85,
    maxScore: 99,
    title: 'Digital Arrest / Fake CBI or Police Video Trial',
    keywords: ['digital arrest', 'cbi', 'cyber crime', 'ncb', 'enforcement directorate', 'ed', 'interpol', 'aadhaar', 'warrant', 'money laundering', 'safe account', 'rbi verification'],
    phrases: ['do not hang up', 'keep camera on', 'stay on video call', 'do not tell anyone', 'arrest warrant'],
    guidance: 'Indian Police, CBI, ED, and Courts never conduct Digital Arrests on video calls or ask for money into a safe/verification account.',
  },
  {
    id: 'sig-trai-sim-block',
    category: 'Digital Arrest / Fake TRAI Telecom Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 80,
    maxScore: 98,
    title: 'Fake TRAI / DoT SIM Disconnection Threat',
    keywords: ['trai', 'telecom', 'dot', 'sim', 'disconnected', 'blocked', 'illegal', 'harassment', 'press 9', 'press 1', 'aadhaar'],
    phrases: ['number will be disconnected', 'sim will be blocked', 'within 2 hours', 'cyber police'],
    guidance: 'TRAI never disconnects mobile numbers via IVR calls or transfers you to police over Skype/WhatsApp.',
  },
  {
    id: 'sig-income-tax-gst',
    category: 'Fake Tax / Govt Notice Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 78,
    maxScore: 96,
    title: 'Fake Income Tax / e-Challan / Legal Notice',
    keywords: ['income tax', 'itr', 'refund', 'tax raid', 'gst', 'echallan', 'e-challan', 'traffic', 'court summon', 'notice', 'apk'],
    phrases: ['pay penalty immediately', 'download challan', 'legal action today', 'tax refund claim'],
    guidance: 'Real tax and traffic notices arrive via official gov.in portals — never pay or install .apk files from WhatsApp.',
  },

  // === 2. E-COMMERCE, QUICK-COMMERCE & LOGISTICS ===
  {
    id: 'sig-ecommerce-cod-qr',
    category: 'E-Commerce / COD & QR Delivery Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 78,
    maxScore: 95,
    title: 'Unsolicited / Fake COD & UPI QR Delivery Message',
    keywords: ['meesho', 'valmo', 'awb', 'amazon', 'flipkart', 'myntra', 'ajio', 'delhivery', 'shadowfax', 'ekart', 'xpressbees', 'out for delivery', 'arriving today', 'cod', 'qr', 'upi'],
    phrases: ['pay rs', 'via upi', 'scanning the qr code', 'contact the delivery agent', 'rider app'],
    guidance: 'Verify AWB and amount strictly inside the official Meesho/Amazon/Flipkart app before paying or calling any mobile number.',
  },
  {
    id: 'sig-quickcommerce-refund-qr',
    category: 'E-Commerce / Quick-Commerce QR Refund Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 85,
    maxScore: 98,
    title: 'Blinkit / Zepto / Swiggy / Zomato Fake Refund QR or PIN Call',
    keywords: ['blinkit', 'zepto', 'instamart', 'bigbasket', 'swiggy', 'zomato', 'refund', 'double charge', 'failed order', 'upi pin', 'qr'],
    phrases: ['scan qr to receive refund', 'enter upi pin for refund', 'instant refund failed', 'customer care whatsapp'],
    guidance: 'Refunds on Blinkit, Zepto, Swiggy, and Zomato go back to the original payment method automatically — never scan a QR or enter UPI PIN.',
  },
  {
    id: 'sig-ecommerce-lucky-draw',
    category: 'E-Commerce Lucky Draw & Scratch Card Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 82,
    maxScore: 98,
    title: 'Fake Amazon / Flipkart / Meesho Scratch Card & Prize',
    keywords: ['flipkart', 'amazon', 'meesho', 'myntra', 'scratch card', 'lucky draw', 'winner', 'prize', 'iphone', 'cashback', 'processing fee', 'gst charge'],
    phrases: ['won a prize', 'claim your reward', 'pay processing fee', 'offer expires today'],
    guidance: 'Legitimate marketplaces never ask for processing fees or taxes via UPI to release prizes or scratch-card rewards.',
  },
  {
    id: 'sig-ecommerce-fake-sale',
    category: 'Fake E-Commerce Deal / Phishing Store',
    expectedLevel: 'HIGH_RISK',
    minScore: 78,
    maxScore: 95,
    title: '90% Off Fake Festival Sale / Clone Store',
    keywords: ['90% off', '95% off', 'big billion', 'great indian', 'flash sale', 'iphone 15', 'macbook', 'cod available', 'xyz', 'top', 'shop'],
    phrases: ['limited stock', 'today only', 'heavy discount', 'pay online for priority'],
    guidance: 'Check the exact domain spelling (amazon.in, flipkart.com). Lookalike domains offering 80–95% off flagships are fake stores.',
  },
  {
    id: 'sig-courier-drugs-parcel',
    category: 'Courier & Customs Trap',
    expectedLevel: 'HIGH_RISK',
    minScore: 85,
    maxScore: 99,
    title: 'FedEx / DHL / India Post Seized Drugs Parcel',
    keywords: ['fedex', 'dhl', 'bluedart', 'india post', 'customs', 'taiwan', 'iran', 'drugs', 'mdma', 'passport', 'seized', 'parcel'],
    phrases: ['parcel seized by customs', 'drugs and passports', 'connect to narcotics', 'clearance fee'],
    guidance: 'Courier companies never connect callers to Police/NCB or ask for money to clear seized parcels.',
  },
  {
    id: 'sig-call-forwarding-401',
    category: 'Call-Forwarding / Courier Hijack Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 88,
    maxScore: 99,
    title: '*401* / *21* Call-Forwarding Delivery Hijack',
    keywords: ['*401*', '*21*', '**21*', 'reschedule', 'address incomplete', 'delivery agent', 'dial', 'forward', 'amazon', 'flipkart'],
    phrases: ['dial *401*', 'dial *21*', 'reschedule delivery', 'confirm address by dialing'],
    guidance: 'Dialing *401* or *21* forwards your incoming calls and voice OTPs to a scammer. Never dial USSD codes for deliveries.',
  },

  // === 3. BANKING, KYC, CARDS & UTILITY ===
  {
    id: 'sig-bank-kyc-freeze',
    category: 'Bank & KYC Phishing',
    expectedLevel: 'HIGH_RISK',
    minScore: 80,
    maxScore: 98,
    title: 'Bank PAN / Aadhaar / YONO KYC Freeze Link',
    keywords: ['sbi', 'yono', 'hdfc', 'icici', 'axis', 'kotak', 'pnb', 'kyc', 'pan', 'suspended', 'blocked', 'frozen', 'otp'],
    phrases: ['account will be blocked', 'update kyc immediately', 'pan kyc expired', 'click link below'],
    guidance: 'Banks never threaten instant account closure via SMS links or collect OTP/PAN via third-party URLs.',
  },
  {
    id: 'sig-credit-card-points',
    category: 'Credit Card Reward / Limit Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 80,
    maxScore: 96,
    title: 'Credit Card Reward Points Expiry / Annual Fee Waiver',
    keywords: ['credit card', 'reward points', 'redeem', 'expiring today', 'limit increase', 'annual fee', 'cvv', 'otp', 'apk'],
    phrases: ['points expiring tonight', 'redeem cash value', 'download bank app apk', 'share card details'],
    guidance: 'Never click reward-redemption links or install .apk files — redeem points only inside your official bank app.',
  },
  {
    id: 'sig-utility-electricity-cut',
    category: 'Utility Disconnection Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 82,
    maxScore: 97,
    title: 'Electricity / Gas / FASTag Disconnection Tonight',
    keywords: ['electricity', 'power', 'bescom', 'msedcl', 'tata power', 'disconnected', 'meter', 'fastag', 'gas', 'bill not updated', 'tonight'],
    phrases: ['power will be cut tonight', 'electricity disconnected at 9:30', 'call officer immediately', 'update previous month bill'],
    guidance: 'Electricity boards never send personal mobile numbers via WhatsApp threatening same-night disconnection.',
  },
  {
    id: 'sig-remote-access-anydesk',
    category: 'Remote-Access App Trap',
    expectedLevel: 'HIGH_RISK',
    minScore: 88,
    maxScore: 99,
    title: 'AnyDesk / TeamViewer / QuickSupport Screen-Share Hijack',
    keywords: ['anydesk', 'teamviewer', 'quicksupport', 'rustdesk', 'screen share', 'remote', '9 digit code', 'support team', 'apk'],
    phrases: ['install anydesk', 'share 9 digit code', 'share your screen', 'download apk'],
    guidance: 'No legitimate bank or support team asks you to install AnyDesk/TeamViewer. Screen sharing gives attackers full access to your banking OTPs.',
  },
  {
    id: 'sig-apk-whatsapp-malware',
    category: 'Malicious APK / WhatsApp Spyware Trap',
    expectedLevel: 'HIGH_RISK',
    minScore: 88,
    maxScore: 99,
    title: 'Wedding Card / e-Challan / PM-Kisan / Bank .APK File',
    keywords: ['.apk', 'apk', 'wedding invitation', 'marriage card', 'echallan', 'pm kisan', 'rto', 'install', 'download'],
    phrases: ['open this invitation apk', 'download challan apk', 'install update apk'],
    guidance: 'Never install .apk files shared on WhatsApp (fake wedding cards, e-challans, or bank updates). They steal SMS OTPs silently.',
  },

  // === 4. UPI & PAYMENT APP TRAPS ===
  {
    id: 'sig-upi-pin-to-receive',
    category: 'UPI Collect / QR Receive Trap',
    expectedLevel: 'HIGH_RISK',
    minScore: 85,
    maxScore: 99,
    title: 'OLX / Quikr Buyer QR or UPI PIN-to-Receive Scam',
    keywords: ['olx', 'quikr', 'army officer', 'buyer', 'qr code', 'upi pin', 'receive money', 'collect request', 'approve', 'gpay', 'phonepe', 'paytm'],
    phrases: ['scan qr to receive', 'enter upi pin to receive', 'approve collect request', 'rs 1 verification'],
    guidance: 'You NEVER enter your UPI PIN or scan a QR code to receive money. Entering a UPI PIN always deducts money.',
  },
  {
    id: 'sig-upi-wrong-transfer',
    category: 'Wrong UPI Transfer / Reversal Scam',
    expectedLevel: 'SUSPICIOUS',
    minScore: 55,
    maxScore: 85,
    title: 'Fake "Sent Money by Mistake" Urgent Refund Pressure',
    keywords: ['sent by mistake', 'wrong number', 'refund back', 'upi', 'hospital emergency', 'screenshot', 'credited'],
    phrases: ['sent money by mistake', 'return immediately', 'check sms only'],
    guidance: 'Never refund money based on a caller’s SMS screenshot. Check your actual bank balance inside your official bank app first, and let the sender raise a bank dispute.',
  },

  // === 5. AI VOICE-CLONE & SOCIAL IMPERSONATION ===
  {
    id: 'sig-voice-clone-relative',
    category: 'AI Voice-Clone Relative Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 82,
    maxScore: 98,
    title: 'Cloned Voice Relative / Friend Calling From New Number',
    keywords: ['papa', 'mom', 'dad', 'beta', 'phone broken', 'phone broke', 'new number', 'friend number', 'accident', 'hospital', 'bail', 'urgent upi'],
    phrases: ['phone is broken', 'phone broke', 'calling from a friend', 'calling from friend', 'dont tell mom', 'dont tell dad', 'need urgent money'],
    guidance: 'Hang up, ask for your pre-agreed Family Safe-Word, and call your relative directly on their saved phone number.',
  },
  {
    id: 'sig-hacked-friend-whatsapp',
    category: 'Social Media / Hacked Friend Impersonation',
    expectedLevel: 'HIGH_RISK',
    minScore: 76,
    maxScore: 94,
    title: 'Hacked WhatsApp / Instagram Friend Asking Urgent Loan',
    keywords: ['urgent help', 'gpay', 'phonepe', 'return tomorrow', 'stuck', 'limit reached', 'account frozen', 'send me'],
    phrases: ['return it by evening', 'upi limit exceeded', 'send to my friend number', 'stuck in emergency'],
    guidance: 'If a friend messages out of the blue for money to a different UPI ID/number, call them on a voice call before sending anything.',
  },
  {
    id: 'sig-deepfake-ceo-boss',
    category: 'Executive / Boss Deepfake Wire Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 82,
    maxScore: 96,
    title: 'Fake Boss / CEO Urgent Gift Cards or Confidential Wire',
    keywords: ['ceo', 'director', 'manager', 'confidential', 'meeting', 'gift cards', 'apple cards', 'wire transfer', 'vendor payment'],
    phrases: ['in a meeting cant talk', 'keep this confidential', 'urgent vendor transfer', 'buy gift cards'],
    guidance: 'Verify any unusual payment request from a manager or colleague via a second trusted channel (official Slack/Teams or live callback).',
  },

  // === 6. JOB, TASK, INVESTMENT & LOAN APPS ===
  {
    id: 'sig-telegram-prepaid-task',
    category: 'Job & Investment Offer Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 86,
    maxScore: 99,
    title: 'Telegram / WhatsApp Prepaid YouTube/Review Task Trap',
    keywords: ['telegram', 'youtube', 'like videos', 'google maps review', 'hotel rating', 'part time', 'prepaid task', 'daily earning', 'vip task'],
    phrases: ['earn rs 3000 daily', 'join telegram group', 'refundable deposit', 'complete prepaid task'],
    guidance: 'Scammers pay small amounts for first 2 tasks to gain trust, then trap victims with big prepaid deposits. Never pay to earn.',
  },
  {
    id: 'sig-fake-hr-deposit',
    category: 'Prepaid Job / Fake HR Deposit Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 82,
    maxScore: 97,
    title: 'Fake Corporate HR Offer Asking Laptop/Security Deposit',
    keywords: ['shortlisted', 'offer letter', 'interview', 'hr', 'google', 'tcs', 'infosys', 'amazon', 'remote job', 'laptop fee', 'registration fee', 'security deposit'],
    phrases: ['pay refundable fee', 'verification deposit', 'confirm your slot', 'training kit fee'],
    guidance: 'Genuine companies never charge candidates for interviews, laptop verification, registration, or offer letters.',
  },
  {
    id: 'sig-investment-stock-crypto',
    category: 'Investment / Pig-Butchering Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 82,
    maxScore: 98,
    title: 'Guaranteed Return Stock / IPO / Crypto WhatsApp Group',
    keywords: ['sebi', 'ipo', 'upper circuit', 'block deal', 'institutional account', 'crypto', 'usdt', 'guaranteed profit', '200%', 'double money', 'withdrawal tax'],
    phrases: ['guaranteed daily profit', 'join vip stock group', 'pay tax to withdraw profit', 'vip institutional app'],
    guidance: 'No legitimate SEBI-registered advisor guarantees fixed/multiplied returns or blocks withdrawals until you pay extra "tax/unlock fees".',
  },
  {
    id: 'sig-predatory-loan-extortion',
    category: 'Instant Loan App / Blackmail Scam',
    expectedLevel: 'HIGH_RISK',
    minScore: 85,
    maxScore: 99,
    title: '7-Day Instant Loan App & Contact-List Blackmail',
    keywords: ['loan', 'overdue', 'repay', 'contacts', 'morphed', 'gallery', 'photos', 'whatsapp status', 'nbfc', 'apk'],
    phrases: ['send photos to your contacts', 'repay double today', 'loan app overdue'],
    guidance: 'Do not pay extortionists further — take screenshots, block numbers, alert close contacts, and file an immediate complaint on 1930 / cybercrime.gov.in.',
  },
  {
    id: 'sig-sextortion-video',
    category: 'Video-Call Sextortion / Blackmail',
    expectedLevel: 'HIGH_RISK',
    minScore: 88,
    maxScore: 99,
    title: 'WhatsApp Video Call Blackmail / Fake Cyber Takedown',
    keywords: ['video recording', 'viral', 'youtube', 'contacts', 'blackmail', 'reputation', 'cyber cell takedown', 'delete video'],
    phrases: ['upload your video', 'pay to delete recording', 'send to family'],
    guidance: 'Paying blackmailers causes repeated demands. Lock social privacy settings, do not pay, block them, and report on cybercrime.gov.in.',
  },

  // === 7. HINGLISH & REGIONAL PATTERNS ===
  {
    id: 'sig-hinglish-cbi-courier',
    category: 'Digital Arrest / Fake Police & CBI',
    expectedLevel: 'HIGH_RISK',
    minScore: 86,
    maxScore: 99,
    title: 'Hinglish Courier / Police / Account-Band Threat',
    keywords: ['pakda gaya', 'mat batana', 'paise bhejo', 'turant', 'band ho jayega', 'giraftar', 'thana', 'khata', 'aapka', 'parcel'],
    phrases: ['kisi ko mat batana', 'parcel pakda gaya', 'turant paise bhejo', 'account band ho jayega'],
    guidance: 'Hinglish pressure threats claiming seized parcels or imminent arrest are scripted scams. Disconnect and inform family.',
  },

  // === 8. LEGITIMATE / SAFE BASELINES (FALSE-POSITIVE PREVENTION) ===
  {
    id: 'sig-safe-ride-otp',
    category: 'Legitimate Ride / Delivery PIN',
    expectedLevel: 'LIKELY_SAFE',
    minScore: 0,
    maxScore: 15,
    title: 'In-Person Uber / Ola / Rapido Ride-Start PIN',
    keywords: ['uber', 'ola', 'rapido', 'cab', 'driver', 'ride otp', 'start trip', 'confirm ride'],
    phrases: ['share your uber otp', 'start the trip', 'confirm the ride'],
    guidance: 'Ride-start PINs are normal ONLY when you are physically at the booked cab and no money, QR scan, or *401* dialing is involved.',
  },
  {
    id: 'sig-safe-bank-debit',
    category: 'Genuine Bank Alert',
    expectedLevel: 'LIKELY_SAFE',
    minScore: 0,
    maxScore: 12,
    title: 'Standard Bank Debit/Credit Alert With Anti-OTP Warning',
    keywords: ['debited', 'credited', 'available balance', 'a/c', 'inr', 'metro rail', 'never share otp'],
    phrases: ['never share otp or pin', 'if not done by you', 'available balance is'],
    guidance: 'Standard informational transaction alert with no suspicious link or payment demand.',
  },
  {
    id: 'sig-safe-official-otp',
    category: 'Legitimate Login / Transaction OTP SMS',
    expectedLevel: 'LIKELY_SAFE',
    minScore: 0,
    maxScore: 12,
    title: 'Automated Bank / App Login OTP Notice (No Caller Asking)',
    keywords: ['is your otp', 'valid for', 'do not share this otp', 'login', 'requested by you'],
    phrases: ['do not share this otp with anyone', 'valid for 5 minutes', 'if not requested by you'],
    guidance: 'Automated OTP SMS triggered by your own login. Simply keep this OTP strictly private and never read it out to callers.',
  },
  {
    id: 'sig-safe-job-interview',
    category: 'Legitimate Interview Invite',
    expectedLevel: 'LIKELY_SAFE',
    minScore: 0,
    maxScore: 15,
    title: 'Standard Interview Scheduling Email (Zero Fees)',
    keywords: ['interview', 'calendar', 'google meet', 'zoom', 'resume', 'hiring team', 'availability'],
    phrases: ['schedule your technical interview', 'share your availability', 'no fees'],
    guidance: 'Normal interview scheduling with no registration/laptop deposit or personal UPI request.',
  },
];

interface CompiledThreatEntry {
  signature: ThreatSignature;
  multiWordKeywords: string[];
  singleWordKeywords: string[];
  phrases: string[];
  maxPossibleWeight: number;
}

const TOKENIZE_APOSTROPHE_RE = /['’]/g;
const TOKENIZE_STRIP_RE = /[^a-z0-9*.\s₹/-]/g;
const WHITESPACE_SPLIT_RE = /\s+/;

// Pre-compile normalized keyword and phrase structures once at module load time
const COMPILED_THREAT_DATASET: CompiledThreatEntry[] = THREAT_DATASET.map((signature) => {
  const multiWordKeywords: string[] = [];
  const singleWordKeywords: string[] = [];
  for (const rawKw of signature.keywords) {
    const kw = rawKw.toLowerCase();
    if (kw.includes(' ')) {
      multiWordKeywords.push(kw);
    } else {
      singleWordKeywords.push(kw);
    }
  }
  const phrases = signature.phrases.map((p) => p.toLowerCase());
  const maxPossibleWeight = Math.max(10, (signature.keywords.length * 2 + phrases.length * 4) * 0.55);
  return {
    signature,
    multiWordKeywords,
    singleWordKeywords,
    phrases,
    maxPossibleWeight,
  };
});

/**
 * Normalizes and tokenizes input text for threat-signature matching.
 */
function tokenize(text: string): Set<string> {
  const cleaned = text.replace(TOKENIZE_APOSTROPHE_RE, '').replace(TOKENIZE_STRIP_RE, ' ');
  return new Set(cleaned.split(WHITESPACE_SPLIT_RE).filter((t) => t.length >= 2));
}

export interface RetrievedThreatMatch {
  signature: ThreatSignature;
  similarity: number;
  matchedTerms: string[];
}

/**
 * Retrieves top matching threat signatures from the pre-compiled dataset via weighted keyword and phrase scoring.
 */
export function retrieveThreatSignatures(text: string, limit = 3): RetrievedThreatMatch[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const lower = trimmed.toLowerCase().replace(TOKENIZE_APOSTROPHE_RE, '');
  const tokens = tokenize(lower);
  const scored: RetrievedThreatMatch[] = [];

  for (const entry of COMPILED_THREAT_DATASET) {
    let score = 0;
    const matchedTerms: string[] = [];

    for (const kw of entry.multiWordKeywords) {
      if (lower.includes(kw)) {
        score += 3;
        matchedTerms.push(kw);
      }
    }

    for (const kw of entry.singleWordKeywords) {
      if (tokens.has(kw) || (kw.startsWith('*') && lower.includes(kw))) {
        score += 2;
        matchedTerms.push(kw);
      }
    }

    for (const phrase of entry.phrases) {
      if (lower.includes(phrase)) {
        score += 5;
        matchedTerms.push(phrase);
      }
    }

    if (score >= 4 && matchedTerms.length >= 2) {
      const similarity = Math.min(0.99, Number((score / entry.maxPossibleWeight).toFixed(2)));
      scored.push({
        signature: entry.signature,
        similarity,
        matchedTerms: Array.from(new Set(matchedTerms)).slice(0, 5),
      });
    }
  }

  return scored.sort((a, b) => b.similarity - a.similarity).slice(0, limit);
}
