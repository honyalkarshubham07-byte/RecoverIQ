import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.SEED_PASSWORD;

if (!url || !serviceKey || !password || password.length < 12) {
  throw new Error(
    "Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SEED_PASSWORD (12+ chars) in .env.local"
  );
}

const db = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const REGIONS = [
  { name: "Maharashtra", state: "Maharashtra" },
  { name: "Karnataka", state: "Karnataka" },
  { name: "Gujarat", state: "Gujarat" },
];

const BRANCHES = [
  { region: "Maharashtra", name: "Pune - Shivajinagar", city: "Pune", state: "Maharashtra", pincode: "411005" },
  { region: "Maharashtra", name: "Nagpur - Sitabuldi", city: "Nagpur", state: "Maharashtra", pincode: "440012" },
  { region: "Karnataka", name: "Bengaluru - Indiranagar", city: "Bengaluru", state: "Karnataka", pincode: "560038" },
  { region: "Karnataka", name: "Mysuru - Saraswathipuram", city: "Mysuru", state: "Karnataka", pincode: "570009" },
  { region: "Gujarat", name: "Ahmedabad - Navrangpura", city: "Ahmedabad", state: "Gujarat", pincode: "380009" },
  { region: "Gujarat", name: "Surat - Athwa", city: "Surat", state: "Gujarat", pincode: "395001" },
];

type Role = "agent" | "l2_manager" | "l1_manager" | "executive";
type SeedUser = {
  email: string;
  name: string;
  role: Role;
  region?: string;
  branch?: string;
  agent?: { pin: string; lat: number; lng: number; buckets?: string[] };
};

const USERS: SeedUser[] = [
  { email: "anita.kulkarni@recoveriq.demo", name: "Anita Kulkarni", role: "executive" },
  { email: "vikram.joshi@recoveriq.demo", name: "Vikram Joshi", role: "l1_manager", region: "Maharashtra" },
  { email: "suresh.gowda@recoveriq.demo", name: "Suresh Gowda", role: "l1_manager", region: "Karnataka" },
  { email: "neha.patil@recoveriq.demo", name: "Neha Patil", role: "l2_manager", region: "Maharashtra", branch: "Pune - Shivajinagar" },
  { email: "sanjay.bhosale@recoveriq.demo", name: "Sanjay Bhosale", role: "l2_manager", region: "Maharashtra", branch: "Nagpur - Sitabuldi" },
  { email: "rahul.shinde@recoveriq.demo", name: "Rahul Shinde", role: "agent", region: "Maharashtra", branch: "Pune - Shivajinagar",
    agent: { pin: "411005", lat: 18.5308, lng: 73.8475 } },
  { email: "pooja.jadhav@recoveriq.demo", name: "Pooja Jadhav", role: "agent", region: "Maharashtra", branch: "Pune - Shivajinagar",
    agent: { pin: "411004", lat: 18.5167, lng: 73.8416 } },
  { email: "amit.kale@recoveriq.demo", name: "Amit Kale", role: "agent", region: "Maharashtra", branch: "Pune - Shivajinagar",
    agent: { pin: "411038", lat: 18.5074, lng: 73.8077, buckets: ["0-30", "31-60"] } },
  { email: "imran.sheikh@recoveriq.demo", name: "Imran Sheikh", role: "agent", region: "Maharashtra", branch: "Nagpur - Sitabuldi",
    agent: { pin: "440010", lat: 21.1458, lng: 79.0882 } },
      { email: "sachin.wankhede@recoveriq.demo", name: "Sachin Wankhede", role: "agent", region: "Maharashtra", branch: "Nagpur - Sitabuldi",
    agent: { pin: "440012", lat: 21.1498, lng: 79.0806 } },

  { email: "kavya.rao@recoveriq.demo", name: "Kavya Rao", role: "l2_manager", region: "Karnataka", branch: "Bengaluru - Indiranagar" },
  { email: "mahesh.hegde@recoveriq.demo", name: "Mahesh Hegde", role: "l2_manager", region: "Karnataka", branch: "Mysuru - Saraswathipuram" },
  { email: "arjun.naik@recoveriq.demo", name: "Arjun Naik", role: "agent", region: "Karnataka", branch: "Bengaluru - Indiranagar",
    agent: { pin: "560038", lat: 12.9784, lng: 77.6408 } },
  { email: "divya.shetty@recoveriq.demo", name: "Divya Shetty", role: "agent", region: "Karnataka", branch: "Bengaluru - Indiranagar",
    agent: { pin: "560068", lat: 12.9081, lng: 77.6238 } },
  { email: "kiran.murthy@recoveriq.demo", name: "Kiran Murthy", role: "agent", region: "Karnataka", branch: "Mysuru - Saraswathipuram",
    agent: { pin: "570009", lat: 12.3051, lng: 76.6551 } },
  { email: "latha.bhat@recoveriq.demo", name: "Latha Bhat", role: "agent", region: "Karnataka", branch: "Mysuru - Saraswathipuram",
    agent: { pin: "570001", lat: 12.3079, lng: 76.6492, buckets: ["61-90", "90+"] } },

  { email: "hiral.shah@recoveriq.demo", name: "Hiral Shah", role: "l1_manager", region: "Gujarat" },
  { email: "jignesh.desai@recoveriq.demo", name: "Jignesh Desai", role: "l2_manager", region: "Gujarat", branch: "Ahmedabad - Navrangpura" },
  { email: "mitesh.patel@recoveriq.demo", name: "Mitesh Patel", role: "l2_manager", region: "Gujarat", branch: "Surat - Athwa" },
  { email: "chirag.trivedi@recoveriq.demo", name: "Chirag Trivedi", role: "agent", region: "Gujarat", branch: "Ahmedabad - Navrangpura",
    agent: { pin: "380009", lat: 23.0396, lng: 72.5614 } },
  { email: "nirali.vyas@recoveriq.demo", name: "Nirali Vyas", role: "agent", region: "Gujarat", branch: "Ahmedabad - Navrangpura",
    agent: { pin: "380015", lat: 23.0225, lng: 72.5714 } },
  { email: "dhruv.parmar@recoveriq.demo", name: "Dhruv Parmar", role: "agent", region: "Gujarat", branch: "Surat - Athwa",
    agent: { pin: "395001", lat: 21.1702, lng: 72.8311 } },
  { email: "komal.solanki@recoveriq.demo", name: "Komal Solanki", role: "agent", region: "Gujarat", branch: "Surat - Athwa",
    agent: { pin: "395007", lat: 21.1594, lng: 72.7706 } },
];

async function main() {
  const { data: regions, error: e1 } = await db
    .from("regions").upsert(REGIONS, { onConflict: "name" }).select("id,name");
  if (e1) throw e1;
  const regionId = new Map(regions!.map((r) => [r.name, r.id]));

  const { data: branches, error: e2 } = await db
    .from("branches")
    .upsert(
      BRANCHES.map(({ region, ...b }) => ({ ...b, region_id: regionId.get(region)! })),
      { onConflict: "region_id,name" }
    )
    .select("id,name");
  if (e2) throw e2;
  const branchId = new Map(branches!.map((b) => [b.name, b.id]));

  const { data: existing, error: e3 } = await db.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (e3) throw e3;
  const byEmail = new Map(existing.users.map((u) => [u.email, u.id]));

  for (const u of USERS) {
    let id = byEmail.get(u.email);
    if (!id) {
      const { data, error } = await db.auth.admin.createUser({
        email: u.email, password, email_confirm: true,
      });
      if (error) throw error;
      id = data.user.id;
    }
    const { error: pe } = await db.from("profiles").upsert(
      {
        id,
        full_name: u.name,
        role: u.role,
        region_id: u.region ? regionId.get(u.region)! : null,
        branch_id: u.branch ? branchId.get(u.branch)! : null,
      },
      { onConflict: "id" }
    );
    if (pe) throw pe;

    if (u.agent) {
      const { error: ae } = await db.from("agent_profiles").upsert(
        {
          agent_id: id,
          home_pincode: u.agent.pin,
          home_lat: u.agent.lat,
          home_lng: u.agent.lng,
          dpd_buckets: u.agent.buckets ?? ["0-30", "31-60", "61-90", "90+"],
        },
        { onConflict: "agent_id" }
      );
      if (ae) throw ae;
    }
    console.log(`OK  ${u.role.padEnd(11)} ${u.email}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});