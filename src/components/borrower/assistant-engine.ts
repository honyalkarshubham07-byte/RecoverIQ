// The account helper's brain: fixed rules, no AI model, no network. It picks what the borrower means from a short list
// and answers ONLY from the account details already on the page, so it cannot invent an amount or promise an outcome.
import { day, money, type MeData } from "./portal-lib";

export type Lang = "en" | "hi";
export type RequestKind = "callback" | "hardship" | "extension" | "settlement";
export type Action = { kind: "pay" } | { kind: "dispute" } | { kind: "help"; request: RequestKind } | { kind: "receipt"; ref: string };
export type Intent =
  | "balance" | "since" | "payments" | "receipt" | "pay" | "contact" | "dispute" | "distress" | "complaint" | "extension"
  | "settlement" | "callback" | "promise" | "status" | "human" | "greeting" | "thanks" | "unknown";
export type Reply = { intent: Intent; text: string; actions: { label: string; action: Action }[] };

export const defaultLang = (code: string | null | undefined): Lang => (code === "hi" ? "hi" : "en");

// Words and phrases (English, Hinglish and Devanagari). Order below is the tie-break priority.
const RULES: [Intent, RegExp][] = [
  ["complaint", /threat|harass|abus|shout|rude|misbehav|intimidat|police|dhamki|dhamkaya|गाली|धमकी|परेशान कर|बदतमीज/i],
  ["distress", /can'?t pay|cannot pay|unable to pay|no money|not able to pay|lost (my )?job|job loss|unemploy|laid off|hospital|medical|illness|\bsick\b|surgery|death|died|passed away|accident|flood|paisa nahi|paise nahi|naukri|bimar|pay nahi kar|नौकरी|बीमार|अस्पताल|मृत्यु|निधन|पैसे नहीं|पैसा नहीं/i],
  ["dispute", /dispute|wrong amount|\bwrong\b|not correct|isn'?t correct|not right|incorrect|mistake|not my loan|not mine|already paid|paid already|i paid|have paid|i have paid|double charg|galat|maine pay kar diya|pehle hi pay|bhar diya|गलत|दे चुका|दे चुकी|भर दिया|मेरा लोन नहीं/i],
  ["settlement", /settle|one[- ]?time|\bots\b|waive|waiver|discount|reduce (the )?amount|kam kar|samjhauta|समझौता|माफ़ी|माफी|छूट|कम कर/i],
  ["extension", /more time|extension|extend|postpone|defer|later date|next week|next month|time chahiye|aur samay|samay chahiye|और समय|समय चाहिए|तारीख बढ़ा|मोहलत/i],
  ["callback", /call me back|call back|callback|please call|phone me|ring me|talk to someone|mujhe call|call karo|call kijiye|वापस कॉल|कॉल करें|कॉल कीजिए|फोन करें/i],
  ["human", /human|real person|a person|someone|representative|officer|manager|grievance|complaint|escalat|insaan|adhikari|आदमी|अधिकारी|शिकायत|मैनेजर/i],
  ["receipt", /receipt|proof of payment|rasid|raseed|रसीद/i],
  ["pay", /pay now|how (do|can|to) i pay|how to pay|make (a )?payment|payment link|pay online|pay kaise|kaise pay|bhugtan kaise|भुगतान कैसे|कैसे भुगतान|पैसे कैसे|कैसे चुका/i],
  ["contact", /when .*(call|contact|visit|message)|contact (hours|time|rules)|calling hours|timing|how many (messages|reminders|calls)|reminders?|kab call|kab tak call|samay|कब कॉल|कब फोन|कब फ़ोन|संपर्क|सम्पर्क|समय|कितने मैसेज|रिमाइंडर/i],
  ["payments", /payment history|my payments|payments? (made|done)|what (have|did) i paid|last payment|paid so far|kitna diya|bhugtan itihas|भुगतान का विवरण|मेरे भुगतान|कितना दिया|कितना चुकाया/i],
  ["since", /since when|how long|how many days|overdue since|days (past due|late|overdue)|missed (emi|instal)|kab se|kitne din|कब से|कितने दिन|छूटी|किस्त/i],
  ["balance", /how much|balance|amount|\bowe\b|outstanding|\bdue\b|pending|remaining|kitna|baki|baaki|bakaya|बकाया|कितना|राशि|बाकी|कितने रुपये/i],
  ["promise", /promise|ptp|committed|vaada|wada|वादा|वचन/i],
  ["status", /status|what is happening|what happens next|my (case|account|request)|stage|स्थिति|क्या हुआ|अगला कदम/i],
  ["greeting", /^\s*(hi|hello|hey|namaste|namaskar|good (morning|afternoon|evening)|नमस्ते|नमस्कार)\b/i],
  ["thanks", /thank|thanks|shukriya|dhanyavad|धन्यवाद|शुक्रिया/i],
];

export function detectIntent(text: string): Intent {
  const t = text.trim().toLowerCase();
  if (!t) return "unknown";
  const hits = RULES.filter(([, re]) => re.test(t));
  if (hits.length === 0) return "unknown";
  return hits[0][0]; // RULES is ordered by priority
}

type Ctx = { d: MeData; lang: Lang };
const latestPayment = (d: MeData) => d.payments.filter((p) => p.status === "confirmed").sort((a, b) => +new Date(b.at) - +new Date(a.at))[0];
const openRequest = (d: MeData, kind: string) => d.summary.requests.find((r) => r.kind === kind && (r.status === "open" || r.status === "in_progress"));
const openDispute = (d: MeData) => (d.summary.dispute && (d.summary.dispute.status === "open" || d.summary.dispute.status === "under_review") ? d.summary.dispute : null);

type Copy = {
  settled: string; owe: (rem: string, over: string, paid: string) => string; overdueFor: (days: number) => string;
  since: (date: string, days: number, missed: number | null) => string; noOverdue: string;
  paymentsSome: (n: number, total: string, last: string, date: string) => string; paymentsNone: string;
  receiptHow: string; receiptNone: string; pay: (rem: string) => string; payPending: (amt: string) => string;
  contact: (start: string, end: string) => string; contactLimits: (day: number, week: number) => string; contactStops: string;
  disputeInfo: string; disputeOpen: (status: string, date: string) => string;
  help: Record<RequestKind, string>; helpOpen: (status: string) => string;
  distress: string; complaint: string; human: string;
  promise: (amt: string, date: string) => string; noPromise: string;
  status: Record<string, string>; statusReq: (n: number) => string;
  greeting: string; thanks: string; unknown: string; closedNo: string;
  labels: { pay: string; dispute: string; callback: string; hardship: string; extension: string; settlement: string; receipt: string };
  reqStatus: Record<string, string>; dispStatus: Record<string, string>;
};

const EN: Copy = {
  settled: "This account is settled, so nothing is due. You can still see your receipts below.",
  owe: (rem, over, paid) => `You currently owe ${rem}. The overdue amount is ${over}, and ${paid} of it has already been paid.`,
  overdueFor: (days) => ` It has been overdue for ${days} days.`,
  since: (date, days, missed) => `Your account has been overdue since ${date} (${days} days).${missed != null ? ` ${missed} instalment${missed === 1 ? " is" : "s are"} missed.` : ""}`,
  noOverdue: "I do not see an overdue date on your account.",
  paymentsSome: (n, total, last, date) => `We have ${n} confirmed payment${n === 1 ? "" : "s"} on record, ${total} in total. The latest was ${last} on ${date}.`,
  paymentsNone: "We have no confirmed payments on record for this account yet. If you believe you have paid, you can raise a dispute and a manager will check.",
  receiptHow: "Every confirmed payment has a Receipt button under \"Payments and receipts\". You can print it or save it as a PDF.",
  receiptNone: "There is no confirmed payment yet, so there is no receipt. A receipt appears here after a payment is confirmed.",
  pay: (rem) => `You can pay ${rem} securely online. The button below opens the payment page, and your receipt appears here after the payment is confirmed.`,
  payPending: (amt) => `You already started a payment of ${amt}. The button below takes you back to it.`,
  contact: (s, e) => `We contact you only between ${s} and ${e} (IST).`,
  contactLimits: (d, w) => ` We send at most ${d} reminder per day and ${w} per week.`,
  contactStops: " Reminders stop once the account is paid, and pause while a dispute is under review.",
  disputeInfo: "If something looks wrong, such as an amount you already paid or a loan that is not yours, you can raise a dispute. A manager reviews it, and reminders and visits pause while it is open.",
  disputeOpen: (status, date) => `You already raised a dispute on ${date}. Its status is "${status}". There is no need to submit it again.`,
  help: {
    callback: "I can send a callback request. Tell us the best time of day, and a person will contact you within the allowed hours.",
    hardship: "I am sorry you are going through this. You can tell us what changed, for example a job loss or an illness. A person reviews every request. I cannot promise an outcome.",
    extension: "You can ask for more time to pay and say when you expect to be able to pay. A person decides on extensions. I cannot promise one.",
    settlement: "A settlement is decided by your lender after review, so I cannot promise or quote one. I can send a request asking to discuss it.",
  },
  helpOpen: (status) => `You already have an open request of this kind (status: ${status}). We will contact you within the allowed hours.`,
  distress: "I am sorry you are going through this. You do not have to handle it alone. You can tell us what changed, or ask for more time. A person reviews every request. I cannot promise an outcome.",
  complaint: "I am sorry this happened. Please raise a dispute and describe what occurred, so a manager reviews it, and recovery pauses while it is open. You can also contact the grievance officer named in your loan agreement or on your lender's website.",
  human: "I am an automated helper, so I cannot make decisions. A person can help: you can request a callback, or raise a dispute for a manager to review. Your loan agreement names the grievance officer.",
  promise: (amt, date) => `A promise of ${amt} by ${date} is recorded on your account.`,
  noPromise: "No promise to pay is recorded on your account. If you need more time, you can ask for an extension.",
  status: { payment_due: "Your payment is due.", promise_recorded: "A promise to pay is recorded.", dispute_under_review: "Your dispute is under review.", paid: "Your account is paid in full.", closed: "Your account is closed." },
  statusReq: (n) => ` You have ${n} request${n === 1 ? "" : "s"} listed under "Your requests".`,
  greeting: "Hello! I can answer questions about your account, such as how much you owe, your payments, how to pay and when we contact you. Choose a question below or type your own.",
  thanks: "You are welcome. Is there anything else about your account?",
  unknown: "I am not sure I understood. I can help with: how much you owe, your payments and receipts, how to pay, when we contact you, disputes, and requests for help or more time. For anything else, ask for a callback and a person will help.",
  closedNo: "This account is already settled, so I cannot start this.",
  labels: { pay: "Pay now", dispute: "Raise a dispute", callback: "Request a callback", hardship: "Tell us about my situation", extension: "Ask for more time", settlement: "Ask about a settlement", receipt: "Open latest receipt" },
  reqStatus: { open: "Received", in_progress: "Being looked at", resolved: "Resolved", declined: "Not approved" },
  dispStatus: { open: "Received", under_review: "Under review", resolved: "Resolved", rejected: "Closed" },
};

// DRAFT translation: have a native speaker review it before real use.
const HI: Copy = {
  settled: "यह खाता निपट चुका है, इसलिए कुछ बकाया नहीं है। आपकी रसीदें नीचे देखी जा सकती हैं।",
  owe: (rem, over, paid) => `आप पर अभी ${rem} बकाया है। अतिदेय राशि ${over} है, जिसमें से ${paid} का भुगतान हो चुका है।`,
  overdueFor: (days) => ` यह ${days} दिन से अतिदेय है।`,
  since: (date, days, missed) => `आपका खाता ${date} से अतिदेय है (${days} दिन)।${missed != null ? ` ${missed} किस्तें छूटी हैं।` : ""}`,
  noOverdue: "आपके खाते में अतिदेय तारीख नहीं दिख रही है।",
  paymentsSome: (n, total, last, date) => `हमारे रिकॉर्ड में ${n} पुष्ट भुगतान हैं, कुल ${total}। सबसे ताज़ा ${date} को ${last} का था।`,
  paymentsNone: "इस खाते पर अभी कोई पुष्ट भुगतान दर्ज नहीं है। अगर आपको लगता है कि आपने भुगतान किया है, तो आप विवाद दर्ज कर सकते हैं और एक प्रबंधक जाँच करेगा।",
  receiptHow: "हर पुष्ट भुगतान के लिए \"भुगतान और रसीदें\" में एक रसीद बटन है। आप उसे प्रिंट कर सकते हैं या PDF में सहेज सकते हैं।",
  receiptNone: "अभी कोई पुष्ट भुगतान नहीं है, इसलिए रसीद नहीं है। भुगतान की पुष्टि के बाद रसीद यहाँ दिखेगी।",
  pay: (rem) => `आप ${rem} का भुगतान सुरक्षित रूप से ऑनलाइन कर सकते हैं। नीचे का बटन भुगतान पृष्ठ खोलता है, और पुष्टि के बाद आपकी रसीद यहाँ दिखेगी।`,
  payPending: (amt) => `आपने ${amt} का भुगतान शुरू कर रखा है। नीचे का बटन आपको वहीं वापस ले जाएगा।`,
  contact: (s, e) => `हम आपसे केवल ${s} से ${e} (IST) के बीच संपर्क करते हैं।`,
  contactLimits: (d, w) => ` हम प्रतिदिन अधिकतम ${d} और प्रति सप्ताह अधिकतम ${w} रिमाइंडर भेजते हैं।`,
  contactStops: " खाता चुकता होने पर रिमाइंडर बंद हो जाते हैं, और विवाद की समीक्षा के दौरान रुक जाते हैं।",
  disputeInfo: "अगर कुछ गलत लगे, जैसे आप पहले ही भुगतान कर चुके हैं या यह ऋण आपका नहीं है, तो आप विवाद दर्ज कर सकते हैं। एक प्रबंधक उसकी समीक्षा करता है, और विवाद खुला रहने तक रिमाइंडर और दौरे रुके रहते हैं।",
  disputeOpen: (status, date) => `आपने ${date} को विवाद दर्ज किया था। उसकी स्थिति "${status}" है। दोबारा भेजने की ज़रूरत नहीं है।`,
  help: {
    callback: "मैं कॉल-बैक का अनुरोध भेज सकता हूँ। दिन का सुविधाजनक समय बताइए, और अनुमत घंटों में एक व्यक्ति आपसे संपर्क करेगा।",
    hardship: "आप जिस स्थिति से गुज़र रहे हैं उसके लिए मुझे खेद है। आप हमें बता सकते हैं कि क्या बदला, जैसे नौकरी जाना या बीमारी। हर अनुरोध की समीक्षा एक व्यक्ति करता है। मैं किसी नतीजे का वादा नहीं कर सकता।",
    extension: "आप भुगतान के लिए और समय माँग सकते हैं और बता सकते हैं कि आप कब तक भुगतान कर पाएँगे। समय बढ़ाने का फ़ैसला एक व्यक्ति करता है। मैं इसका वादा नहीं कर सकता।",
    settlement: "समझौते का फ़ैसला समीक्षा के बाद आपका ऋणदाता करता है, इसलिए मैं न वादा कर सकता हूँ न कोई राशि बता सकता हूँ। मैं इस पर बात करने का अनुरोध भेज सकता हूँ।",
  },
  helpOpen: (status) => `इस प्रकार का एक अनुरोध पहले से खुला है (स्थिति: ${status})। हम अनुमत घंटों में आपसे संपर्क करेंगे।`,
  distress: "आप जिस स्थिति से गुज़र रहे हैं उसके लिए मुझे खेद है। आपको इसे अकेले नहीं संभालना है। आप हमें बता सकते हैं कि क्या बदला, या और समय माँग सकते हैं। हर अनुरोध की समीक्षा एक व्यक्ति करता है। मैं किसी नतीजे का वादा नहीं कर सकता।",
  complaint: "यह सुनकर खेद है। कृपया विवाद दर्ज करके बताइए कि क्या हुआ, ताकि एक प्रबंधक उसकी समीक्षा करे; विवाद खुला रहने तक वसूली रुकी रहती है। आप अपने ऋण अनुबंध या ऋणदाता की वेबसाइट पर बताए गए शिकायत अधिकारी से भी संपर्क कर सकते हैं।",
  human: "मैं एक स्वचालित सहायक हूँ, इसलिए फ़ैसले नहीं ले सकता। एक व्यक्ति मदद कर सकता है: आप कॉल-बैक माँग सकते हैं, या प्रबंधक की समीक्षा के लिए विवाद दर्ज कर सकते हैं। शिकायत अधिकारी का नाम आपके ऋण अनुबंध में है।",
  promise: (amt, date) => `आपके खाते पर ${date} तक ${amt} के भुगतान का वादा दर्ज है।`,
  noPromise: "आपके खाते पर भुगतान का कोई वादा दर्ज नहीं है। अगर आपको और समय चाहिए, तो आप समय बढ़ाने का अनुरोध कर सकते हैं।",
  status: { payment_due: "आपका भुगतान बकाया है।", promise_recorded: "भुगतान का एक वादा दर्ज है।", dispute_under_review: "आपके विवाद की समीक्षा चल रही है।", paid: "आपका खाता पूरा चुकता है।", closed: "आपका खाता बंद है।" },
  statusReq: (n) => ` \"आपके अनुरोध\" में ${n} अनुरोध दिख रहे हैं।`,
  greeting: "नमस्ते! मैं आपके खाते के बारे में सवालों के जवाब दे सकता हूँ, जैसे कितना बकाया है, आपके भुगतान, भुगतान कैसे करें और हम कब संपर्क करते हैं। नीचे से कोई सवाल चुनिए या अपना सवाल लिखिए।",
  thanks: "आपका स्वागत है। क्या आपके खाते के बारे में कुछ और पूछना है?",
  unknown: "मैं ठीक से समझ नहीं पाया। मैं इनमें मदद कर सकता हूँ: कितना बकाया है, आपके भुगतान और रसीदें, भुगतान कैसे करें, हम कब संपर्क करते हैं, विवाद, और मदद या और समय के अनुरोध। बाकी के लिए कॉल-बैक माँगिए, कोई व्यक्ति आपकी मदद करेगा।",
  closedNo: "यह खाता पहले ही निपट चुका है, इसलिए मैं यह शुरू नहीं कर सकता।",
  labels: { pay: "अभी भुगतान करें", dispute: "विवाद दर्ज करें", callback: "कॉल-बैक माँगें", hardship: "अपनी स्थिति बताएँ", extension: "और समय माँगें", settlement: "समझौते के बारे में पूछें", receipt: "ताज़ा रसीद खोलें" },
  reqStatus: { open: "प्राप्त", in_progress: "देखा जा रहा है", resolved: "निपटा", declined: "स्वीकृत नहीं" },
  dispStatus: { open: "प्राप्त", under_review: "समीक्षा में", resolved: "निपटा", rejected: "बंद" },
};
const COPY: Record<Lang, Copy> = { en: EN, hi: HI };

export const SUGGESTIONS: Record<Lang, string[]> = {
  en: ["How much do I owe?", "Show my payments", "How do I pay?", "When will you contact me?", "I want to raise a dispute", "I need more time"],
  hi: ["मुझ पर कितना बकाया है?", "मेरे भुगतान दिखाइए", "भुगतान कैसे करूँ?", "आप कब संपर्क करते हैं?", "मैं विवाद दर्ज करना चाहता हूँ", "मुझे और समय चाहिए"],
};
// A settled account only gets informational suggestions (nothing it could not act on).
export function suggestionsFor(lang: Lang, open: boolean): string[] {
  const all = SUGGESTIONS[lang];
  return open ? all : all.filter((_, i) => i <= 1 || i === 3);
}
export const greeting = (lang: Lang) => COPY[lang].greeting;
export const HELPER_NOTE: Record<Lang, string> = {
  en: "Automated helper. It follows fixed rules and uses only the details on this page. It cannot make promises or decisions, and your questions are not saved or sent anywhere.",
  hi: "स्वचालित सहायक (हिंदी प्रारूप, समीक्षा बाकी)। यह तय नियमों पर चलता है और केवल इस पृष्ठ की जानकारी का उपयोग करता है। यह वादे या फ़ैसले नहीं कर सकता, और आपके सवाल सहेजे या कहीं भेजे नहीं जाते।",
};

export function answer(text: string, d: MeData, lang: Lang): Reply {
  const intent = detectIntent(text);
  const c = COPY[lang];
  const s = d.summary;
  const L = c.labels;
  const open = s.case_open;
  const ctx: Ctx = { d, lang };
  void ctx;
  const actions: Reply["actions"] = [];
  let out = "";

  switch (intent) {
    case "balance": {
      if (!open || s.amount_remaining <= 0) { out = c.settled; break; }
      out = c.owe(money(s.amount_remaining), money(s.overdue_amount), money(s.amount_recovered));
      if (s.days_past_due > 0) out += c.overdueFor(s.days_past_due);
      actions.push({ label: L.pay, action: { kind: "pay" } });
      break;
    }
    case "since": {
      out = s.overdue_since ? c.since(day(s.overdue_since), s.days_past_due, s.missed_emis) : c.noOverdue;
      if (!open) out = c.settled;
      break;
    }
    case "payments": {
      const paid = d.payments.filter((p) => p.status === "confirmed");
      if (paid.length === 0) { out = c.paymentsNone; break; }
      const last = latestPayment(d);
      out = c.paymentsSome(paid.length, money(paid.reduce((a, p) => a + p.amount, 0)), money(last.amount), day(last.at));
      actions.push({ label: L.receipt, action: { kind: "receipt", ref: last.ref } });
      break;
    }
    case "receipt": {
      const last = latestPayment(d);
      if (!last) { out = c.receiptNone; break; }
      out = c.receiptHow;
      actions.push({ label: L.receipt, action: { kind: "receipt", ref: last.ref } });
      break;
    }
    case "pay": {
      if (!open || s.amount_remaining <= 0) { out = c.settled; break; }
      out = s.pending_payment ? c.payPending(money(s.pending_payment.amount)) : c.pay(money(s.amount_remaining));
      actions.push({ label: L.pay, action: { kind: "pay" } });
      break;
    }
    case "contact": {
      const w = s.contact_window;
      out = w?.start && w?.end ? c.contact(w.start, w.end) : "";
      if (s.reminder_limits?.per_day != null && s.reminder_limits?.per_week != null) out += c.contactLimits(s.reminder_limits.per_day, s.reminder_limits.per_week);
      out += c.contactStops;
      out = out.trim();
      break;
    }
    case "dispute":
    case "complaint": {
      const od = openDispute(d);
      if (!open) { out = c.closedNo; break; }
      if (od) { out = c.disputeOpen(c.dispStatus[od.status] ?? od.status, day(od.raised_at)); break; }
      out = intent === "complaint" ? c.complaint : c.disputeInfo;
      if (intent === "dispute" && /paid/i.test(text)) {
        const paid = d.payments.filter((p) => p.status === "confirmed");
        if (paid.length === 0) out += " " + c.paymentsNone;
        else { const last = latestPayment(d); out += " " + c.paymentsSome(paid.length, money(paid.reduce((a, p) => a + p.amount, 0)), money(last.amount), day(last.at)); }
      }
      actions.push({ label: L.dispute, action: { kind: "dispute" } });
      break;
    }
    case "distress":
    case "callback":
    case "extension":
    case "settlement": {
      if (!open) { out = c.closedNo; break; }
      const kind: RequestKind = intent === "distress" ? "hardship" : intent;
      const existing = openRequest(d, kind);
      if (existing) { out = c.helpOpen(c.reqStatus[existing.status] ?? existing.status); break; }
      out = intent === "distress" ? c.distress : c.help[kind];
      actions.push({ label: L[kind], action: { kind: "help", request: kind } });
      if (intent === "distress" && !openRequest(d, "extension")) actions.push({ label: L.extension, action: { kind: "help", request: "extension" } });
      break;
    }
    case "human": {
      out = c.human;
      if (open) {
        if (!openRequest(d, "callback")) actions.push({ label: L.callback, action: { kind: "help", request: "callback" } });
        if (!openDispute(d)) actions.push({ label: L.dispute, action: { kind: "dispute" } });
      }
      break;
    }
    case "promise": {
      if (s.open_promise) out = c.promise(money(s.open_promise.amount), day(s.open_promise.date));
      else {
        out = c.noPromise;
        if (open && !openRequest(d, "extension")) actions.push({ label: L.extension, action: { kind: "help", request: "extension" } });
      }
      break;
    }
    case "status": {
      out = c.status[s.status] ?? c.status.payment_due;
      if (s.requests.length > 0) out += c.statusReq(s.requests.length);
      break;
    }
    case "greeting": out = c.greeting; break;
    case "thanks": out = c.thanks; break;
    default: {
      out = c.unknown;
      if (open && !openRequest(d, "callback")) actions.push({ label: L.callback, action: { kind: "help", request: "callback" } });
    }
  }
  return { intent, text: out, actions };
}
