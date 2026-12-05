import { retrieveThreatSignatures } from './scamDataset';
import type {
  AnalyzeMode,
  HelplineItem,
  HookTacticId,
  MatchedThreatPattern,
  OfficialReference,
  RiskLevel,
  TacticScore,
  UrlInspection,
} from './types';

interface TacticRule {
  id: HookTacticId;
  label: string;
  description: string;
  weight: number;
  patterns: { regex: RegExp; tag: string }[];
}

const TACTIC_RULES: TacticRule[] = [
  {
    id: 'urgency',
    label: 'Urgency & Panic Deadlines',
    description: 'Forces you to act in minutes so you do not stop to verify.',
    weight: 22,
    patterns: [
      { regex: /\b((?:within|in)\s*\d+\s*(min|minute|minutes|hr|hour|hours)|immediately|right now|urgent|urgently|last warning|final notice|expires? today|today only|tonight|turant)\b/gi, tag: 'Countdown / immediate deadline' },
      { regex: /\b(accounts?\s*(will be\s*)?(blocked|frozen|suspended|closed|deactivated)|sims?\s*(will be\s*)?(blocked|disconnected)|numbers?(?:\s+on\s+your\s+\w+)?\s*(will be\s*)?(disconnected|suspended)|power\s*(will be\s*)?cut|electricity\s*disconnected|band ho jayega)\b/gi, tag: 'Threat of account/SIM/utility cut' },
      { regex: /\b(arrest warrant|non-bailable|fir\s*(filed|registered)|case registered|court order|legal action)\b/gi, tag: 'Legal/warrant threat' },
    ],
  },
  {
    id: 'secrecy',
    label: 'Secrecy & Isolation',
    description: 'Tries to keep you alone on the line and away from family.',
    weight: 26,
    patterns: [
      { regex: /\b(do not|don't|never)\s*(hang up|disconnect|cut the call|leave the call|tell anyone|inform anyone|talk to family|speak to anyone)|kisi ko mat batana|mat batana\b/gi, tag: 'Isolation / stay on line' },
      { regex: /\b(stay on\s*(the\s*)?(call|video|skype|whatsapp)|keep camera on|lock\s*(the\s*)?(door|room)|confidential investigation|national security|secret verification)\b/gi, tag: 'Digital arrest isolation' },
      { regex: /\b(do not share this|keep it private|between us)\b/gi, tag: 'Secrecy pressure' },
    ],
  },
  {
    id: 'authority',
    label: 'Authority & Brand Spoofing',
    description: 'Drops official agency, police, bank, or courier names to create fear or blind trust.',
    weight: 22,
    patterns: [
      { regex: /\b(digital arrest|cyber\s*(crime|cell|police)|cbi|central bureau|enforcement directorate|narcotics|ncb|trai|rbi|reserve bank|income tax|sebi|interpol)\b/gi, tag: 'Police / CBI / Govt agency claim' },
      { regex: /\b(customs|fedex|dhl|bluedart|india post|delhivery|shadowfax|ekart|valmo|xpressbees|ecom\s*express|dtdc|awb\s*[:#-]?\s*[a-z0-9-]+|parcel\s*(seized|held|stuck)|illegal parcel|drugs?\s*(in|inside)\s*parcel|aadhaar\s*(misused|linked|suspended))\b/gi, tag: 'Courier / Logistics / AWB claim' },
      { regex: /\b(meesho|amazon|flipkart|myntra|ajio|nykaa|snapdeal|blinkit|zepto|instamart|bigbasket|swiggy|zomato|bescom|msedcl|tata power|fastag|kyc\s*(pending|expired|update|blocked)|pan\s*(card\s*)?(update|expired)|sbi|hdfc|icici|axis\s*bank|paytm\s*kyc|electricity\s*(bill|power)\s*(cut|disconnect))\b/gi, tag: 'E-Commerce / Quick-Commerce / Bank / Utility claim' },
    ],
  },
  {
    id: 'coercion',
    label: 'Money, OTP & Remote-Access Coercion',
    description: 'Asks for money, OTP/PIN, a "verification transfer", or screen-sharing apps.',
    weight: 28,
    patterns: [
      { regex: /\b(safe account|escrow account|rbi\s*verification|security deposit|refundable(?:\s+[a-z]+){0,3}\s+deposit|processing fee|registration fee|clearance fee|customs duty|release fee|withdrawal tax)\b/gi, tag: 'Fake verification / clearance fee' },
      { regex: /\b(share\s*(your\s*)?(otp|pin|cvv|mpin)|send\s*(money|rs\.?|inr|₹)|transfer\s*(money|funds|rs\.?|inr|₹)|pay\s*\*?(rs\.?|inr|₹)\s*[\d,.]+|via\s*upi|upi\s*pin|scan(?:ning)?\s*(the\s*)?qr\s*(code)?)\b/gi, tag: 'Payment / UPI / QR / PIN demand' },
      { regex: /(?:anydesk|teamviewer|quicksupport|rustdesk|screen\s*share|share\s*(?:your\s*)?screen|download\s*(?:this\s*)?(?:app|apk)|[a-z0-9_-]+\.apk\b|\.apk\b|\*401\*|\*\*21\*|\*21\*)/gi, tag: 'Remote-access / APK / call-forwarding trap' },
      { regex: /\b(prepaid task|like and subscribe|liking youtube|telegram\s*(?:task|group|channel)|guaranteed\s*(?:\d+%\s*)?(return|profit)|double\s*(your\s*)?money|part[- ]time\s*(job|earning)|upper circuit|block deal|reward points|scratch card|lucky draw|paise bhejo|vip\s*(?:task|ipo))\b/gi, tag: 'Task / investment / reward fee trap' },
    ],
  },
  {
    id: 'emotional',
    label: 'Relative Emergency / Voice-Clone Hook',
    description: 'Mimics a loved one in trouble using a new number or urgent plea.',
    weight: 22,
    patterns: [
      { regex: /\b(my\s*(phone|number)\s*(is\s*)?(broke|broken|lost|changed)|calling from\s*(a\s*)?(new|friend's|friend|hospital|police)\s*number|voice\s*sounds?\s*different)\b/gi, tag: 'New number / voice excuse' },
      { regex: /\b(in\s*(the\s*)?(hospital|accident|jail|police station|trouble)|need\s*(urgent\s*)?(money|cash|help)|don't tell\s*(mom|dad|papa|mummy|parents))\b/gi, tag: 'Emergency + secrecy plea' },
      { regex: /\b(mom|dad|uncle|aunty|beta|bhai|sister).{0,45}\b(urgent|transfer|upi|send\s*money|accident|arrested)\b/gi, tag: 'Family emergency money plea' },
    ],
  },
];

const OFFICIAL_DOMAIN_ALLOWLIST = new Set([
  'sbi.co.in',
  'onlinesbi.sbi',
  'hdfcbank.com',
  'icicibank.com',
  'axisbank.com',
  'kotak.com',
  'rbi.org.in',
  'uidai.gov.in',
  'epfindia.gov.in',
  'indiapost.gov.in',
  'cybercrime.gov.in',
  'sancharsaathi.gov.in',
  'npci.org.in',
  'paytm.com',
  'phonepe.com',
  'fedex.com',
  'dhl.com',
  'bluedart.com',
  'amazon.in',
  'flipkart.com',
]);

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  'cutt.ly',
  'rb.gy',
  't.co',
  'is.gd',
  'shorturl.at',
  'ow.ly',
  'rebrand.ly',
]);

const RISKY_TLDS = ['.xyz', '.top', '.click', '.loan', '.tk', '.ml', '.ga', '.cf', '.gq', '.buzz', '.vip', '.icu', '.work'];

const IMPERSONATED_BRANDS = [
  'sbi',
  'onlinesbi',
  'hdfc',
  'icici',
  'axis',
  'kotak',
  'paytm',
  'phonepe',
  'gpay',
  'rbi',
  'uidai',
  'aadhaar',
  'epfo',
  'indiapost',
  'fedex',
  'dhl',
  'bluedart',
  'trai',
  'cbi',
  'police',
  'kyc',
  'amazon',
  'flipkart',
];

const DEFAULT_HELPLINES: HelplineItem[] = [
  {
    label: 'National Cyber Crime Helpline (India)',
    value: '1930',
    note: 'Call immediately if money was sent or an OTP/screen was shared.',
  },
  {
    label: 'Official Cyber Crime Portal',
    value: 'https://cybercrime.gov.in',
    note: 'File a formal complaint or report suspect calls/accounts.',
  },
  {
    label: 'Chakshu / Sanchar Saathi',
    value: 'https://sancharsaathi.gov.in',
    note: 'Report fraudulent calls, WhatsApp messages, and SMS headers.',
  },
];

interface Playbook {
  realityCheck: string;
  actionSteps: string[];
  sayThisScripts: string[];
  extraHelplines?: HelplineItem[];
}

const PLAYBOOKS: Record<string, Playbook> = {
  'Digital Arrest / Fake Police & CBI': {
    realityCheck:
      'Indian Police, CBI, ED, Narcotics, and Courts NEVER conduct "Digital Arrests" over WhatsApp/Skype video calls and NEVER demand money into a "safe" or "RBI verification" account.',
    actionSteps: [
      'Hang up or end the video call right now — disconnecting is completely legal and safe.',
      'Do NOT keep your camera on, do NOT share Aadhaar/bank balances, and do NOT transfer any money.',
      'Call 1930 or talk to a family member before taking any action.',
    ],
    sayThisScripts: [
      'I am disconnecting this call now. If there is a real notice, send a physical summons to my address or local police station.',
      'I never discuss identity or bank details on video calls. Goodbye.',
    ],
  },
  'Bank & KYC Phishing': {
    realityCheck:
      'Real banks NEVER block your account via an SMS link, NEVER ask for OTP/PIN/CVV, and NEVER ask you to install screen-sharing apps for KYC.',
    actionSteps: [
      'Do NOT tap the link, scan any QR code, or share any OTP/PIN.',
      'Close the message and check your account only inside your bank’s official app.',
      'If worried, call the customer care number printed on the back of your debit/credit card.',
    ],
    sayThisScripts: [
      'I will verify my KYC directly at my bank branch or via the official app. Do not contact me here.',
    ],
  },
  'E-Commerce / COD & QR Delivery Scam': {
    realityCheck:
      'Scammers blast fake or unsolicited Meesho, Amazon, Flipkart, Valmo, and quick-commerce "out for delivery — pay via UPI / scan QR" messages with personal 10-digit numbers to collect money for unordered parcels or steal UPI/OTP access.',
    actionSteps: [
      'Do NOT scan any QR code, pay via UPI, or call the 10-digit mobile number listed in the SMS/WhatsApp message.',
      'Open the official Meesho, Amazon, Flipkart, Blinkit, or Zepto app directly and check "My Orders" to verify if this AWB and Rs. amount actually exist.',
      'If a rider shows up with an unordered COD parcel or demands pre-payment over phone, refuse the parcel and report it on 1930 or cybercrime.gov.in.',
    ],
    sayThisScripts: [
      'I did not authorize any payment on WhatsApp. I will only verify and pay inside the official app.',
    ],
  },
  'Courier & Customs Trap': {
    realityCheck:
      'Courier companies (FedEx, DHL, India Post) and Customs NEVER transfer calls directly to "Cyber Police" or ask for instant UPI payments to clear a parcel.',
    actionSteps: [
      'Hang up immediately — "illegal parcel / drugs in your Aadhaar" is a known scripted scam.',
      'Do NOT pay customs/clearance fees or share your Aadhaar copy on WhatsApp.',
      'If you actually ordered something, track it only on the official courier website using your own order ID.',
    ],
    sayThisScripts: [
      'I did not send any parcel and will not verify anything on a call. Please return it to sender.',
    ],
  },
  'AI Voice-Clone Relative Scam': {
    realityCheck:
      'Scammers clone voices from short social media clips and call from "new" or "hospital" numbers demanding instant UPI transfers while begging you not to tell parents/spouse.',
    actionSteps: [
      'Pause and hang up — do NOT send money even if the voice sounds 100% like your relative.',
      'Call your relative directly on their OLD saved phone number from your contacts.',
      'Ask your pre-agreed Family Safe-Word (or a personal question only they know).',
    ],
    sayThisScripts: [
      'Tell me our family safe-word right now. Until we speak on your saved number, I cannot send any money.',
    ],
  },
  'Job & Investment Offer Scam': {
    realityCheck:
      'Legitimate employers and SEBI-registered platforms NEVER ask you to pay "registration fees", "security deposits", or complete prepaid Telegram tasks to unlock bigger payouts.',
    actionSteps: [
      'Stop sending money immediately — small early payouts are bait to trap larger deposits.',
      'Leave the Telegram/WhatsApp group and block the handler.',
      'Verify any job offer directly on the company’s official careers website.',
    ],
    sayThisScripts: [
      'I do not pay fees or deposit money for jobs or tasks. Remove my contact.',
    ],
  },
  'Remote-Access App Trap': {
    realityCheck:
      'No bank, customer support, or government officer ever needs AnyDesk, TeamViewer, QuickSupport, or an .apk file on your phone. Screen-sharing lets scammers steal OTPs and drain accounts.',
    actionSteps: [
      'Do NOT install any .apk file or share the 9-digit AnyDesk/TeamViewer code.',
      'If already installed, turn OFF mobile data/Wi-Fi right now and uninstall the app.',
      'Call 1930 and your bank immediately to freeze outgoing transfers if you shared screen access.',
    ],
    sayThisScripts: [
      'I will never install screen-sharing apps or APK files. Ending this call now.',
    ],
  },
  'Suspicious Link / Impersonation': {
    realityCheck:
      'Scammers buy cheap lookalike domains (often ending in .xyz, .top, or using hyphens like bank-kyc-update) that imitate trusted brands.',
    actionSteps: [
      'Do NOT open the link or enter your phone number, password, or card details.',
      'Type the official website address yourself or open the official mobile app.',
      'Use "Ask My Family" below if you want a second pair of eyes before doing anything.',
    ],
    sayThisScripts: [
      'I do not open unverified links. I will check on the official website directly.',
    ],
  },
  'Likely Safe / Informational': {
    realityCheck:
      'No strong scam coercion, secrecy, or phishing link patterns were detected in this text, though you should still never share OTPs or PINs with anyone.',
    actionSteps: [
      'Still avoid clicking unexpected links if you did not initiate the request.',
      'Verify independently via your official app if any transaction looks unfamiliar.',
    ],
    sayThisScripts: [
      'Thanks — I will verify this directly inside my official app.',
    ],
  },
};

/**
 * Checks whether a hostname matches a verified official Indian banking, government, or e-commerce domain.
 */
export function isAllowlistedDomain(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^www\./, '');
  for (const allowed of OFFICIAL_DOMAIN_ALLOWLIST) {
    if (lower === allowed || lower.endsWith(`.${allowed}`)) {
      return true;
    }
  }
  return false;
}

/**
 * Extracts and normalizes candidate HTTP(S) URLs and bare domains from input text.
 */
export function extractCandidateUrls(text: string, explicitUrl?: string): string[] {
  const found = new Set<string>();
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
  const bareDomainRegex = /\b(?:[a-z0-9-]+\.)+(?:com|in|co\.in|org|net|xyz|top|click|loan|tk|ml|ga|cf|gq|buzz|vip|icu|work|ly|me|io|app|gov\.in)(?:\/[^\s<>"{}|\\^`[\]]*)?/gi;

  if (explicitUrl?.trim()) {
    const cleaned = explicitUrl.trim();
    found.add(/^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`);
  }

  for (const match of text.match(urlRegex) ?? []) {
    found.add(match.replace(/[.,;!?)]+$/, ''));
  }

  for (const match of text.match(bareDomainRegex) ?? []) {
    const cleaned = match.replace(/[.,;!?)]+$/, '');
    const alreadyCovered = Array.from(found).some((existing) => existing.includes(cleaned));
    if (!alreadyCovered) {
      found.add(`https://${cleaned}`);
    }
  }

  return Array.from(found).slice(0, 4);
}

const DNS_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_DNS_CACHE_ENTRIES = 200;
const dnsCache = new Map<string, { status: UrlInspection['dnsStatus']; records: string[]; expiresAt: number }>();

async function queryCloudflareDns(hostname: string): Promise<{
  status: UrlInspection['dnsStatus'];
  records: string[];
}> {
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) {
    return { status: 'resolved', records: [hostname] };
  }

  const now = Date.now();
  const cached = dnsCache.get(hostname);
  if (cached && cached.expiresAt > now) {
    return { status: cached.status, records: cached.records };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);

  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=A`,
      {
        headers: { accept: 'application/dns-json' },
        signal: controller.signal,
      },
    );
    if (!res.ok) {
      return { status: 'lookup_skipped', records: [] };
    }
    const data = (await res.json()) as {
      Status?: number;
      Answer?: Array<{ data?: string }>;
    };
    const records = (data.Answer ?? [])
      .map((item) => item.data)
      .filter((val): val is string => Boolean(val))
      .slice(0, 3);

    const result: { status: UrlInspection['dnsStatus']; records: string[] } =
      data.Status === 0 && records.length > 0
        ? { status: 'resolved', records }
        : { status: 'nxdomain_or_unregistered', records: [] };

    if (dnsCache.size >= MAX_DNS_CACHE_ENTRIES) {
      const oldestKey = dnsCache.keys().next().value;
      if (oldestKey) dnsCache.delete(oldestKey);
    }
    dnsCache.set(hostname, { ...result, expiresAt: now + DNS_CACHE_TTL_MS });
    return result;
  } catch {
    return { status: 'lookup_skipped', records: [] };
  } finally {
    clearTimeout(timeout);
  }
}

export async function inspectUrls(text: string, explicitUrl?: string): Promise<UrlInspection[]> {
  const candidates = extractCandidateUrls(text, explicitUrl);
  if (candidates.length === 0) return [];

  return Promise.all(
    candidates.map(async (rawUrl) => {
      let hostname = rawUrl;
      let pathname = '';
      try {
        const parsed = new URL(rawUrl);
        hostname = parsed.hostname.toLowerCase();
        pathname = parsed.pathname.toLowerCase();
      } catch {
        hostname = rawUrl.replace(/^https?:\/\//i, '').split('/')[0].toLowerCase();
      }

      const allowlisted = isAllowlistedDomain(hostname);
      const riskFlags: string[] = [];
      let riskPoints = 0;

      if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) {
        riskFlags.push('Direct IP address link instead of an official domain');
        riskPoints += 35;
      }
      if (hostname.includes('xn--')) {
        riskFlags.push('Punycode / lookalike character encoding detected');
        riskPoints += 30;
      }
      if (pathname.endsWith('.apk') || rawUrl.toLowerCase().includes('.apk')) {
        riskFlags.push('Links to an Android .apk download (high malware risk)');
        riskPoints += 40;
      }
      if (URL_SHORTENERS.has(hostname.replace(/^www\./, ''))) {
        riskFlags.push('Shortened link hides the true destination website');
        riskPoints += 22;
      }
      if (RISKY_TLDS.some((tld) => hostname.endsWith(tld))) {
        riskFlags.push(`High-abuse domain extension (${hostname.slice(hostname.lastIndexOf('.'))})`);
        riskPoints += 25;
      }
      if (!allowlisted) {
        const matchedBrand = IMPERSONATED_BRANDS.find((brand) => hostname.includes(brand));
        if (matchedBrand) {
          riskFlags.push(`Contains "${matchedBrand}" on a non-official domain (${hostname})`);
          riskPoints += 35;
        } else if (hostname.split('-').length >= 3) {
          riskFlags.push('Multi-hyphenated domain pattern common in phishing sites');
          riskPoints += 15;
        }
      }
      if (rawUrl.startsWith('http://')) {
        riskFlags.push('Unencrypted HTTP link');
        riskPoints += 10;
      }

      const dns = allowlisted
        ? { status: 'lookup_skipped' as const, records: [] }
        : await queryCloudflareDns(hostname);
      if (dns.status === 'nxdomain_or_unregistered' && !allowlisted) {
        riskFlags.push('Domain did not resolve to active DNS A-records');
      }

      return {
        url: rawUrl,
        hostname,
        isOfficialAllowlisted: allowlisted,
        riskFlags,
        dnsStatus: dns.status,
        dnsRecords: dns.records,
        riskPoints: allowlisted ? 0 : Math.min(riskPoints, 65),
      };
    }),
  );
}

function classifyScamCategory(
  tactics: TacticScore[],
  urlInspections: UrlInspection[],
  rawText: string,
): string {
  const lower = rawText.toLowerCase();
  const hasRemoteApp = /(anydesk|teamviewer|quicksupport|rustdesk|\.apk|screen\s*share)/i.test(rawText);
  if (hasRemoteApp) return 'Remote-Access App Trap';

  const hasDigitalArrest =
    /(digital arrest|cbi|cyber\s*(police|cell|crime)|enforcement directorate|narcotics|arrest warrant|stay on\s*(the\s*)?(call|video|skype))/i.test(
      rawText,
    );
  if (hasDigitalArrest) return 'Digital Arrest / Fake Police & CBI';

  const hasEcommerceCod =
    /(meesho|valmo|amazon|flipkart|myntra|ajio|nykaa|blinkit|zepto|instamart|bigbasket|swiggy|zomato|delhivery|shadowfax|ekart|awb)/i.test(
      rawText,
    ) &&
    /(pay|upi|qr|rs\.?|inr|₹|refund|cashback|prize|scratch|cod|delivery agent)/i.test(rawText);
  if (hasEcommerceCod) return 'E-Commerce / COD & QR Delivery Scam';

  const hasCourier = /(fedex|dhl|bluedart|india post|customs|illegal parcel|parcel\s*(seized|held|stuck))/i.test(
    rawText,
  );
  if (hasCourier) return 'Courier & Customs Trap';

  const emotionalScore = tactics.find((t) => t.id === 'emotional')?.score ?? 0;
  if (emotionalScore > 0) return 'AI Voice-Clone Relative Scam';

  const hasJob =
    /(prepaid task|telegram\s*(task|group)|guaranteed\s*(return|profit)|part[- ]time\s*(job|earning)|registration fee|processing fee)/i.test(
      rawText,
    );
  if (hasJob) return 'Job & Investment Offer Scam';

  const hasBankKyc = /(kyc|sbi|hdfc|icici|axis|paytm|phonepe|upi|otp|cvv|mpin|account\s*(blocked|frozen|suspended))/i.test(
    lower,
  );
  if (hasBankKyc) return 'Bank & KYC Phishing';

  if (urlInspections.some((u) => u.riskFlags.length > 0)) {
    return 'Suspicious Link / Impersonation';
  }

  return 'Likely Safe / Informational';
}

export function redactSensitiveText(text: string): string {
  return text
    .replace(/\b\d{10,16}\b/g, (digits) => `${digits.slice(0, 2)}••••${digits.slice(-2)}`)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

export interface ForensicDraft {
  scamCategory: string;
  riskScore: number;
  riskLevel: RiskLevel;
  headline: string;
  calmSummary: string;
  whyItIsATrap: string[];
  realityCheck: string;
  actionSteps: string[];
  sayThisScripts: string[];
  verifyChecklist: string[];
  tactics: TacticScore[];
  urlInspections: UrlInspection[];
  officialMatches: OfficialReference[];
  matchedPatterns: MatchedThreatPattern[];
  helplines: HelplineItem[];
}

/**
 * Catalog of official websites and helplines for frequently impersonated brands and government agencies.
 */
export const OFFICIAL_REFERENCES: { pattern: RegExp; ref: OfficialReference }[] = [
  {
    pattern: /\b(sbi|yono|state bank)\b/i,
    ref: {
      entity: 'State Bank of India (SBI)',
      officialDomain: 'sbi.co.in / onlinesbi.sbi',
      officialHelpline: '1800 1234 / 1800 2100',
      verificationRule: 'SBI never sends .xyz/.top KYC links or asks for OTP/PAN via WhatsApp.',
    },
  },
  {
    pattern: /\b(hdfc)\b/i,
    ref: {
      entity: 'HDFC Bank',
      officialDomain: 'hdfcbank.com',
      officialHelpline: '1800 1600 / 1800 2600',
      verificationRule: 'Only update KYC inside the official HDFC MobileBanking app or branch.',
    },
  },
  {
    pattern: /\b(icici)\b/i,
    ref: {
      entity: 'ICICI Bank',
      officialDomain: 'icicibank.com',
      officialHelpline: '1800 1080',
      verificationRule: 'ICICI never asks you to install AnyDesk/TeamViewer or click third-party KYC links.',
    },
  },
  {
    pattern: /\b(axis\s*bank)\b/i,
    ref: {
      entity: 'Axis Bank',
      officialDomain: 'axisbank.com',
      officialHelpline: '1860 419 5555',
      verificationRule: 'Ignore SMS links threatening immediate Axis account suspension.',
    },
  },
  {
    pattern: /\b(paytm|phonepe|gpay|google pay|upi)\b/i,
    ref: {
      entity: 'UPI / Digital Payments (NPCI)',
      officialDomain: 'npci.org.in',
      officialHelpline: '1930 (Fraud) / 14440 (DigiSaathi)',
      verificationRule: 'You NEVER enter a UPI PIN or scan a QR code to RECEIVE money.',
    },
  },
  {
    pattern: /\b(cbi|digital arrest|cyber\s*(crime|cell)|police|narcotics|ncb|enforcement directorate|rbi|reserve bank)\b/i,
    ref: {
      entity: 'Police / CBI / RBI / Govt Agencies',
      officialDomain: 'cybercrime.gov.in / rbi.org.in',
      officialHelpline: '1930 / 112',
      verificationRule: 'Digital Arrest does NOT exist in Indian law. Police & RBI never hold video-call trials or "safe accounts".',
    },
  },
  {
    pattern: /\b(trai|sim\s*block|telecom|aadhaar|uidai)\b/i,
    ref: {
      entity: 'TRAI / DoT / UIDAI (Aadhaar)',
      officialDomain: 'sancharsaathi.gov.in / uidai.gov.in',
      officialHelpline: '1947 (UIDAI) / 1930 (Fraud)',
      verificationRule: 'TRAI never disconnects numbers via automated calls or asks for Aadhaar verification transfers.',
    },
  },
  {
    pattern: /\b(meesho|valmo)\b/i,
    ref: {
      entity: 'Meesho / Valmo Logistics',
      officialDomain: 'meesho.com / valmo.in',
      officialHelpline: '080-61799600 (In-app Support)',
      verificationRule: 'Always verify AWB & COD amount inside the official Meesho app before scanning any QR or paying a rider.',
    },
  },
  {
    pattern: /\b(amazon)\b/i,
    ref: {
      entity: 'Amazon India',
      officialDomain: 'amazon.in',
      officialHelpline: '1800 3000 9009 (In-app Support)',
      verificationRule: 'Amazon never asks for pre-payment via WhatsApp QR codes or *401* dial codes.',
    },
  },
  {
    pattern: /\b(flipkart|ekart)\b/i,
    ref: {
      entity: 'Flipkart / Ekart',
      officialDomain: 'flipkart.com / ekartlogistics.com',
      officialHelpline: '044-45614700 (In-app Support)',
      verificationRule: 'Only confirm orders and refunds inside the official Flipkart app — ignore lucky draws and personal helpline numbers.',
    },
  },
  {
    pattern: /\b(blinkit|zepto|instamart|swiggy|zomato|bigbasket)\b/i,
    ref: {
      entity: 'Quick-Commerce (Blinkit / Zepto / Swiggy / Zomato)',
      officialDomain: 'blinkit.com / zepto.co.in / swiggy.com',
      officialHelpline: 'In-app Help Center only',
      verificationRule: 'Quick-commerce platforms never ask you to scan a QR code or enter UPI PIN to receive a refund.',
    },
  },
  {
    pattern: /\b(fedex|dhl|bluedart|india post|customs|parcel)\b/i,
    ref: {
      entity: 'Courier & India Post / Customs',
      officialDomain: 'indiapost.gov.in / fedex.com',
      officialHelpline: '1800 266 6868 (India Post)',
      verificationRule: 'Couriers never transfer calls to "Narcotics/CBI" or demand Aadhaar/UPI clearance fees on WhatsApp.',
    },
  },
];

/**
 * Matches impersonated banks, agencies, or e-commerce brands to their verified official contacts.
 */
export function detectOfficialReferences(text: string): OfficialReference[] {
  const seen = new Set<string>();
  const matches: OfficialReference[] = [];
  for (const item of OFFICIAL_REFERENCES) {
    if (item.pattern.test(text) && !seen.has(item.ref.entity)) {
      seen.add(item.ref.entity);
      matches.push(item.ref);
      if (matches.length >= 3) break;
    }
  }
  return matches;
}

/**
 * Runs deterministic 5-axis hook scoring, RAG threat-signature matching, and live DNS inspection.
 */
export async function runForensicAnalysis(
  text: string,
  _mode: AnalyzeMode,
  explicitUrl?: string,
): Promise<ForensicDraft> {
  const combinedText = explicitUrl ? `${text}\n${explicitUrl}`.trim() : text.trim();
  const urlInspections = await inspectUrls(text, explicitUrl);

  const tactics: TacticScore[] = TACTIC_RULES.map((rule) => {
    const matches = new Set<string>();
    for (const pattern of rule.patterns) {
      pattern.regex.lastIndex = 0;
      let hit: RegExpExecArray | null;
      while ((hit = pattern.regex.exec(combinedText)) !== null) {
        const prefix = combinedText.slice(Math.max(0, hit.index - 18), hit.index).toLowerCase();
        // Skip defensive bank disclaimers like "never share OTP" or benign ride/delivery doorstep PINs
        if (rule.id === 'coercion') {
          if (/\b(never|do not|don't)\s+$/.test(prefix)) continue;
          const isInPersonServiceOtp =
            /\b(uber|ola|rapido|cab|ride|swiggy|zomato|amazon|flipkart|blinkit|zepto|delivery)\b/i.test(combinedText) &&
            /\b(otp|pin)\b/i.test(hit[0]) &&
            !/\b(bank|kyc|upi\s*pin|refund|cancel|fee|pay|transfer|\*401\*|anydesk|teamviewer|\.apk)\b/i.test(combinedText);
          if (isInPersonServiceOtp) continue;
        }
        matches.add(`${pattern.tag}: "${hit[0].trim()}"`);
        break;
      }
    }
    const rawScore = matches.size === 0 ? 0 : Math.min(100, rule.weight + (matches.size - 1) * 28);
    return {
      id: rule.id,
      label: rule.label,
      description: rule.description,
      score: rawScore,
      matches: Array.from(matches),
    };
  });

  const activeTactics = tactics.filter((t) => t.score > 0);
  const tacticPoints = activeTactics.reduce((sum, item) => sum + Math.round(item.score * 0.42), 0);
  const multiTacticBonus = activeTactics.length >= 2 ? (activeTactics.length - 1) * 14 : 0;
  const maxUrlRisk = urlInspections.reduce((max, u) => Math.max(max, u.riskPoints), 0);
  const upiCollectFlag =
    /(approve\s*(the\s*)?upi|upi\s*pin\s*(to\s*)?(receive|claim)|collect\s*request)/i.test(combinedText) ? 35 : 0;

  const hasPersonalPhoneContact =
    /(contact|call|whatsapp|reach).{0,45}\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/i.test(combinedText) ||
    /\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/.test(combinedText);
  const hasEcommerceBrand =
    /\b(meesho|valmo|amazon|flipkart|myntra|ajio|nykaa|blinkit|zepto|instamart|bigbasket|swiggy|zomato|delhivery|shadowfax|ekart|awb)\b/i.test(
      combinedText,
    );
  const hasPaymentOrQrDemand =
    /\b(pay|upi|qr|scan|rs\.?|inr|₹|refund|cashback|prize|cod)\b/i.test(combinedText);

  const codQrTrapFlag =
    hasEcommerceBrand && hasPaymentOrQrDemand && (hasPersonalPhoneContact || /\b(qr|upi|awb)\b/i.test(combinedText))
      ? 35
      : 0;

  // Reduce false positives ONLY on standard informational bank alerts or non-payment ride PINs
  const hasAntiFraudDisclaimer =
    /(never share\s*(your\s*)?(otp|pin|cvv)|do not share otp|if not done by you)/i.test(combinedText) &&
    urlInspections.every((u) => u.riskFlags.length === 0) &&
    activeTactics.length <= 1;

  const isLegitRideOrDeliveryOtp =
    /\b(uber|ola|rapido)\b/i.test(combinedText) &&
    /\b(otp|pin)\b/i.test(combinedText) &&
    !hasPaymentOrQrDemand &&
    !hasPersonalPhoneContact &&
    urlInspections.length === 0 &&
    activeTactics.length === 0;

  const ragMatches = retrieveThreatSignatures(combinedText, 3);
  const topRag = ragMatches[0];
  const ragBoost =
    topRag &&
    topRag.signature.expectedLevel === 'HIGH_RISK' &&
    (topRag.similarity >= 0.45 || (topRag.similarity >= 0.3 && topRag.matchedTerms.length >= 3))
      ? Math.max(35, Math.round(topRag.similarity * 55))
      : 0;

  const apkMalwareFlag =
    /(?:[a-z0-9_-]+\.apk\b|\.apk\b|\*401\*|\*\*21\*|\*21\*|\b(?:anydesk|teamviewer|quicksupport|rustdesk)\b)/i.test(
      combinedText,
    )
      ? 55
      : 0;
  const utilityTrapFlag =
    /\b(bescom|msedcl|tata power|electricity|power\s*cut|fastag)\b/i.test(combinedText) && hasPersonalPhoneContact
      ? 25
      : 0;

  let riskScore = Math.min(
    99,
    tacticPoints + multiTacticBonus + maxUrlRisk + upiCollectFlag + codQrTrapFlag + apkMalwareFlag + utilityTrapFlag + ragBoost,
  );
  if (
    hasAntiFraudDisclaimer ||
    isLegitRideOrDeliveryOtp ||
    (topRag?.signature.expectedLevel === 'LIKELY_SAFE' &&
      topRag.similarity >= 0.45 &&
      maxUrlRisk === 0 &&
      codQrTrapFlag === 0 &&
      upiCollectFlag === 0)
  ) {
    riskScore = Math.min(riskScore, 15);
  }
  if (riskScore === 0 && urlInspections.some((u) => !u.isOfficialAllowlisted && u.url)) {
    riskScore = 25;
  }

  let riskLevel: RiskLevel = 'LIKELY_SAFE';
  if (riskScore >= 60) {
    riskLevel = 'HIGH_RISK';
  } else if (riskScore >= 28) {
    riskLevel = 'SUSPICIOUS';
  }

  const scamCategory =
    riskLevel === 'LIKELY_SAFE'
      ? topRag?.signature.expectedLevel === 'LIKELY_SAFE'
        ? topRag.signature.category
        : 'Likely Safe / Informational'
      : topRag && topRag.signature.expectedLevel !== 'LIKELY_SAFE' && topRag.similarity >= 0.45
        ? topRag.signature.category
        : classifyScamCategory(tactics, urlInspections, combinedText);

  const playbook = PLAYBOOKS[scamCategory] ?? PLAYBOOKS['Suspicious Link / Impersonation'];

  const whyItIsATrap: string[] = [];
  for (const tactic of activeTactics) {
    whyItIsATrap.push(`${tactic.label}: ${tactic.matches.join('; ')}`);
  }
  for (const inspection of urlInspections) {
    for (const flag of inspection.riskFlags) {
      whyItIsATrap.push(`Link check (${inspection.hostname}): ${flag}`);
    }
  }
  if (upiCollectFlag > 0) {
    whyItIsATrap.push('UPI trap: You never need to enter your UPI PIN to RECEIVE money.');
  }
  if (codQrTrapFlag > 0) {
    whyItIsATrap.push(
      'E-commerce COD / QR risk: Demands UPI/QR payment and lists an unverified personal mobile number outside the official app.',
    );
  }
  if (whyItIsATrap.length === 0) {
    whyItIsATrap.push('No high-pressure urgency, secrecy demands, or lookalike phishing links were found.');
  }

  const headline =
    riskLevel === 'HIGH_RISK'
      ? `STOP — ${scamCategory} Detected`
      : riskLevel === 'SUSPICIOUS'
        ? `PAUSE & VERIFY — ${scamCategory}`
        : 'Low Scam Risk — Still Verify Independently';

  const calmSummary =
    riskLevel === 'HIGH_RISK'
      ? `Take a breath. This matches classic ${scamCategory} hook tactics designed to scare or rush you into losing money or control. Do not act under pressure.`
      : riskLevel === 'SUSPICIOUS'
        ? `This message or link shows warning signs (${scamCategory}). Pause for 2 minutes and verify through an official number or trusted family member first.`
        : 'This looks informational with no clear coercion hooks, though you should never share an OTP, PIN, or screen access with anyone.';

  const verifyChecklist =
    riskLevel === 'LIKELY_SAFE'
      ? [
          'Confirm you initiated this ride, order, or request yourself inside the official app.',
          'Never share banking OTPs, UPI PINs, or remote screen access with anyone.',
        ]
      : [
          'Stop and hang up — real Police, CBI, and Banks never punish you for disconnecting.',
          'Verify independently via an official toll-free number or saved family contact.',
          'Never share OTPs, UPI PINs, or install screen-sharing apps like AnyDesk.',
        ];

  return {
    scamCategory,
    riskScore,
    riskLevel,
    headline,
    calmSummary,
    whyItIsATrap,
    realityCheck: playbook.realityCheck,
    actionSteps: playbook.actionSteps,
    sayThisScripts: playbook.sayThisScripts,
    verifyChecklist,
    tactics,
    urlInspections,
    officialMatches: detectOfficialReferences(combinedText),
    matchedPatterns: ragMatches.map((m) => ({
      id: m.signature.id,
      title: m.signature.title,
      category: m.signature.category,
      expectedLevel: m.signature.expectedLevel,
      similarity: m.similarity,
      matchedTerms: m.matchedTerms,
    })),
    helplines: [...DEFAULT_HELPLINES, ...(playbook.extraHelplines ?? [])],
  };
}
