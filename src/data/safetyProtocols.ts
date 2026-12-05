export type FreezeScenario = 'money_sent' | 'otp_shared' | 'remote_app';

export interface FreezeProtocol {
  id: FreezeScenario;
  title: string;
  urgency: string;
  steps: string[];
  warning: string;
  requiresOfflineDisconnect: boolean;
  primaryHelpline: string;
  ussdResetCode: string | null;
}

export const FREEZE_PROTOCOLS: Record<FreezeScenario, FreezeProtocol> = {
  money_sent: {
    id: 'money_sent',
    title: 'Money / UPI Already Sent — Golden Hour Freeze',
    urgency: 'Act within 15–60 minutes to put a lien/hold on the scammer’s receiving account.',
    steps: [
      'Call 1930 (India National Cyber Crime Helpline) immediately — give your UTR / transaction ID so banks can freeze the trail.',
      'Open your bank or UPI app’s Dispute / Report Fraud section and raise an unauthorized/fraudulent transfer dispute.',
      'File on https://cybercrime.gov.in under "Financial Fraud" with screenshots of the chat, UPI ID, and bank debit SMS.',
    ],
    warning: 'Never pay a "refund agent" or "recovery expert" online — those are second-wave scams.',
    requiresOfflineDisconnect: false,
    primaryHelpline: '1930',
    ussdResetCode: null,
  },
  otp_shared: {
    id: 'otp_shared',
    title: 'Shared Bank OTP / Card CVV / Clicked KYC Link',
    urgency: 'Block cards and freeze netbanking before an unauthorized debit executes.',
    steps: [
      'Call your bank’s official fraud/card-block helpline (printed on the back of your debit/credit card) and block the card & netbanking immediately.',
      'Change your netbanking, UPI, and email passwords from a clean device.',
      'Dial 1930 right away if any debit SMS arrives, and save screenshots of the phishing link/SMS.',
    ],
    warning: 'Do not answer follow-up calls claiming to "cancel" the transaction for another OTP.',
    requiresOfflineDisconnect: false,
    primaryHelpline: '1930',
    ussdResetCode: null,
  },
  remote_app: {
    id: 'remote_app',
    title: 'Installed AnyDesk / TeamViewer / .apk or Dialed *401*',
    urgency: 'Cut the attacker’s live remote control & call-forwarding hijack right now.',
    steps: [
      'Turn ON Airplane Mode (or turn OFF Wi-Fi & Mobile Data) immediately to kick the attacker off your screen.',
      'If you dialed *401* or *21*, dial ##002# right now to erase all unconditional call-forwarding.',
      'Uninstall AnyDesk / TeamViewer / unknown .apk apps while offline, then change your UPI & banking PINs from a DIFFERENT family phone.',
    ],
    warning: 'Do not turn mobile data back on until the remote-access app is completely uninstalled.',
    requiresOfflineDisconnect: true,
    primaryHelpline: '1930',
    ussdResetCode: '##002#',
  },
};

/**
 * Resolves the appropriate 120-second post-incident Emergency Freeze Protocol for a given incident type.
 */
export function getFreezeProtocol(scenario: FreezeScenario): FreezeProtocol {
  return FREEZE_PROTOCOLS[scenario];
}

/**
 * Infers the most urgent Emergency Freeze scenario from raw incident text.
 */
export function routeEmergencyProtocolFromText(incidentText: string): FreezeProtocol {
  const lower = incidentText.toLowerCase();
  if (/(anydesk|teamviewer|quicksupport|\.apk|\*401\*|\*21\*|screen\s*share|call\s*forward)/i.test(lower)) {
    return FREEZE_PROTOCOLS.remote_app;
  }
  if (/(sent\s*(?:money|rs|inr|₹)|paid\s*(?:rs|inr|₹|\d|via\s*upi)|transferred|upi\s*paid|debited|money\s*lost)/i.test(lower)) {
    return FREEZE_PROTOCOLS.money_sent;
  }
  return FREEZE_PROTOCOLS.otp_shared;
}
