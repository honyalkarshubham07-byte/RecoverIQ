export type NudgeLang = "en" | "hi" | "mr" | "kn" | "gu";
export type NudgeKind = "payment_link" | "receipt";

export type TemplateVars = {
  lender: string;
  name: string;
  account: string;
  amount: number;
  link?: string | null;
  receipt?: string | null;
};

// DRAFT translations: have a native speaker review before real use.
const SMS: Record<NudgeKind, Record<NudgeLang, string>> = {
  payment_link: {
    en: "{lender}: Dear {name}, ₹{amount} is overdue on your loan account {account}. You can pay securely here: {link}. If you have already paid, please ignore this message.",
    hi: "{lender}: प्रिय {name}, आपके ऋण खाते {account} पर ₹{amount} बकाया है। यहाँ सुरक्षित भुगतान करें: {link}। यदि आप भुगतान कर चुके हैं तो इस संदेश को अनदेखा करें।",
    mr: "{lender}: प्रिय {name}, तुमच्या कर्ज खात्यावर {account} ₹{amount} थकीत आहेत. येथे सुरक्षितपणे भरणा करा: {link}. तुम्ही आधीच भरले असल्यास हा संदेश दुर्लक्षित करा.",
    kn: "{lender}: ಪ್ರಿಯ {name}, ನಿಮ್ಮ ಸಾಲ ಖಾತೆ {account} ನಲ್ಲಿ ₹{amount} ಬಾಕಿ ಇದೆ. ಇಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಪಾವತಿಸಿ: {link}. ನೀವು ಈಗಾಗಲೇ ಪಾವತಿಸಿದ್ದರೆ ಈ ಸಂದೇಶವನ್ನು ನಿರ್ಲಕ್ಷಿಸಿ.",
    gu: "{lender}: પ્રિય {name}, તમારા લોન ખાતા {account} પર ₹{amount} બાકી છે. અહીં સુરક્ષિત રીતે ચુકવણી કરો: {link}. જો તમે પહેલેથી ચૂકવણી કરી દીધી હોય તો આ સંદેશને અવગણો.",
  },
  receipt: {
    en: "{lender}: Dear {name}, we received ₹{amount} towards your loan account {account}. Receipt no. {receipt}. Thank you.",
    hi: "{lender}: प्रिय {name}, आपके ऋण खाते {account} के लिए ₹{amount} प्राप्त हुए। रसीद संख्या {receipt}। धन्यवाद।",
    mr: "{lender}: प्रिय {name}, तुमच्या कर्ज खात्यासाठी {account} ₹{amount} मिळाले. पावती क्रमांक {receipt}. धन्यवाद.",
    kn: "{lender}: ಪ್ರಿಯ {name}, ನಿಮ್ಮ ಸಾಲ ಖಾತೆ {account} ಗೆ ₹{amount} ಸ್ವೀಕರಿಸಲಾಗಿದೆ. ರಸೀದಿ ಸಂಖ್ಯೆ {receipt}. ಧನ್ಯವಾದಗಳು.",
    gu: "{lender}: પ્રિય {name}, તમારા લોન ખાતા {account} માટે ₹{amount} મળ્યા છે. રસીદ નંબર {receipt}. આભાર.",
  },
};

const SUPPORTED: NudgeLang[] = ["en", "hi", "mr", "kn", "gu"];

export function normaliseLang(input: string | null | undefined): NudgeLang {
  const base = (input ?? "").toLowerCase().split("-")[0] as NudgeLang;
  return SUPPORTED.includes(base) ? base : "en";
}

export function formatRupees(n: number): string {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);
}

function fill(template: string, v: TemplateVars): string {
  return template
    .split("{lender}").join(v.lender)
    .split("{name}").join(v.name)
    .split("{account}").join(v.account)
    .split("{amount}").join(formatRupees(v.amount))
    .split("{link}").join(v.link ?? "")
    .split("{receipt}").join(v.receipt ?? "");
}

export function renderSms(kind: NudgeKind, lang: NudgeLang, v: TemplateVars): string {
  return fill(SMS[kind][lang] ?? SMS[kind].en, v);
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

export function renderEmail(kind: NudgeKind, lang: NudgeLang, v: TemplateVars) {
  const text = renderSms(kind, lang, v);
  const subject =
    kind === "receipt"
      ? `${v.lender}: Payment receipt ${v.receipt ?? ""}`.trim()
      : `${v.lender}: Payment due on account ${v.account}`;
  let body = escapeHtml(text);
  if (v.link) {
    const safe = escapeHtml(v.link);
    body = body.split(safe).join(`<a href="${safe}">${safe}</a>`);
  }
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#111">${body}</div>`;
  return { subject, text, html };
}