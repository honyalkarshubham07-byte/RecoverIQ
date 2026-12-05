import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Missing Supabase env vars in .env.local");
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

// Optional: team members' own numbers, e.g. DEMO_LIVE_PHONES=+919XXXXXXXXX,+918XXXXXXXXX
const livePhones = (process.env.DEMO_LIVE_PHONES ?? "").split(",").map((s) => s.trim()).filter(Boolean);
for (const p of livePhones) {
  if (!/^\+91[6-9][0-9]{9}$/.test(p)) throw new Error("DEMO_LIVE_PHONES contains an invalid number");
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261205);
const pick = <T>(a: T[]): T => a[Math.floor(rand() * a.length)];
const roundTo = (n: number, step: number) => Math.round(n / step) * step;

// Fixed anchor so re-running never changes the data.
const ANCHOR = Date.UTC(2026, 11, 5);
const dayStr = (daysAgo: number) => new Date(ANCHOR - daysAgo * 86400000).toISOString().slice(0, 10);

const NAMES = {
  mr: {
    lang: "mr",
    first: ["Rohit", "Sneha", "Prasad", "Aditi", "Omkar", "Rutuja", "Nikhil", "Shweta", "Tushar", "Madhuri", "Ganesh", "Pallavi", "Yogesh", "Kavita", "Swapnil", "Mangesh"],
    last: ["Deshmukh", "Kulkarni", "Pawar", "Gaikwad", "Jadhav", "More", "Chavan", "Salunkhe", "Wagh", "Kadam", "Joshi", "Naik", "Mane", "Bhosale"],
  },
  kn: {
    lang: "kn",
    first: ["Manjunath", "Lakshmi", "Ravi", "Shobha", "Harish", "Deepa", "Prakash", "Anitha", "Naveen", "Savitha", "Girish", "Rekha", "Mahesh", "Vidya"],
    last: ["Gowda", "Shetty", "Hegde", "Nayak", "Reddy", "Rao", "Bhat", "Kamath", "Patil", "Murthy"],
  },
  gu: {
    lang: "gu",
    first: ["Jignesh", "Hetal", "Dipak", "Nirali", "Chirag", "Komal", "Bhavesh", "Pooja", "Kiran", "Mansi", "Hardik", "Dhruv", "Ritu", "Parth"],
    last: ["Patel", "Shah", "Desai", "Mehta", "Trivedi", "Parmar", "Solanki", "Vyas", "Joshi", "Chauhan", "Modi", "Thakkar"],
  },
} as const;

const BRANCHES = [
  { name: "Pune - Shivajinagar", code: "PNQ", city: "Pune", state: "Maharashtra", pool: "mr", pins: ["411004", "411005", "411009", "411014", "411038", "411045"] },
  { name: "Nagpur - Sitabuldi", code: "NAG", city: "Nagpur", state: "Maharashtra", pool: "mr", pins: ["440001", "440010", "440012", "440015", "440022"] },
  { name: "Bengaluru - Indiranagar", code: "BLR", city: "Bengaluru", state: "Karnataka", pool: "kn", pins: ["560008", "560034", "560038", "560068", "560102"] },
  { name: "Mysuru - Saraswathipuram", code: "MYS", city: "Mysuru", state: "Karnataka", pool: "kn", pins: ["570001", "570008", "570009", "570017", "570023"] },
  { name: "Ahmedabad - Navrangpura", code: "AMD", city: "Ahmedabad", state: "Gujarat", pool: "gu", pins: ["380001", "380006", "380009", "380015", "380054"] },
  { name: "Surat - Athwa", code: "SRT", city: "Surat", state: "Gujarat", pool: "gu", pins: ["395001", "395003", "395006", "395007", "395009"] },
] as const;

const PRODUCTS = [
  { name: "Personal Loan", emi: [4000, 22000] },
  { name: "Two-Wheeler Loan", emi: [2500, 6500] },
  { name: "Business Loan", emi: [12000, 65000] },
  { name: "Home Loan", emi: [14000, 48000] },
  { name: "Gold Loan", emi: [3000, 15000] },
  { name: "Consumer Durable Loan", emi: [1500, 5000] },
];
const STREETS = ["Station Road", "MG Road", "Temple Street", "Market Yard Road", "Gandhi Nagar", "Lake View Colony", "Ring Road", "College Road"];

function missedEmis() {
  const r = rand();
  if (r < 0.3) return 1;
  if (r < 0.55) return 2;
  if (r < 0.73) return 3;
  if (r < 0.85) return 4;
  if (r < 0.94) return 5;
  return 6;
}

const PER_BRANCH = 34;
const rows: Record<string, string | number>[] = [];
let seq = 0;

for (const b of BRANCHES) {
  const pool = NAMES[b.pool];
  for (let i = 0; i < PER_BRANCH; i++) {
    seq++;
    const product = pick(PRODUCTS);
    const emi = roundTo(product.emi[0] + rand() * (product.emi[1] - product.emi[0]), 50);
    const missed = missedEmis();
    const overdue = emi * missed + Math.round(emi * missed * 0.02);
    const num = String(seq).padStart(6, "0");
    const name = `${pick([...pool.first])} ${pick([...pool.last])}`;
    const phone = seq <= livePhones.length ? livePhones[seq - 1] : `+9100000${String(seq).padStart(5, "0")}`;
    rows.push({
      account_number: `${b.code}-LN-${num}`,
      borrower_ref: `B-${b.code}-${num}`,
      full_name: name,
      phone,
      email: `${name.toLowerCase().replace(/\s+/g, ".")}.${seq}@example.com`,
      address: `${Math.floor(rand() * 400) + 1}, ${pick(STREETS)}, ${b.city}`,
      city: b.city,
      state: b.state,
      pincode: pick([...b.pins]),
      language: pool.lang,
      branch_name: b.name,
      product: product.name,
      emi_amount: emi,
      outstanding_amount: emi * (6 + Math.floor(rand() * 42)),
      overdue_amount: overdue,
      missed_emis: missed,
      overdue_since: dayStr((missed - 1) * 30 + 5 + Math.floor(rand() * 25)),
    });
  }
}

const BATCH = 25;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type IntakeResult = {
  received: number; inserted: number; updated: number;
  unchanged: number; rejected: number; errors: unknown[];
};

async function sendBatch(batch: typeof rows, attempt = 1): Promise<IntakeResult> {
  const { data, error } = await db.rpc("intake_overdue_accounts", { p_rows: batch, p_actor: null });
  if (!error) return data as unknown as IntakeResult;
  const transient = /fetch failed|ECONNRESET|ETIMEDOUT|ENOTFOUND|502|503|504/i.test(`${error.message} ${error.details}`);
  if (transient && attempt < 4) {
    console.warn(`Network hiccup, retrying (attempt ${attempt + 1} of 4)...`);
    await sleep(1500 * attempt);
    return sendBatch(batch, attempt + 1);
  }
  throw error;
}

async function main() {
  const totals = { received: 0, inserted: 0, updated: 0, unchanged: 0, rejected: 0 };
  for (let i = 0; i < rows.length; i += BATCH) {
    const res = await sendBatch(rows.slice(i, i + BATCH));
    totals.received += res.received;
    totals.inserted += res.inserted;
    totals.updated += res.updated;
    totals.unchanged += res.unchanged;
    totals.rejected += res.rejected;
    for (const e of res.errors.slice(0, 5)) console.error("REJECTED", e);
    console.log(`Batch ${Math.floor(i / BATCH) + 1} of ${Math.ceil(rows.length / BATCH)} done`);
  }
  console.log(totals);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});