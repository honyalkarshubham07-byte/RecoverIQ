import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type Role = Database["public"]["Enums"]["user_role"];

export const HOME_BY_ROLE: Record<Role, string> = {
  agent: "/agent",
  l2_manager: "/manager",
  l1_manager: "/manager",
  executive: "/executive",
};

export const getProfile = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, role, branch_id, region_id, is_active")
    .eq("id", user.id)
    .maybeSingle();
  return data && data.is_active ? data : null;
});

export async function requireRole(...roles: Role[]) {
  const profile = await getProfile();
  if (!profile) redirect("/auth/no-access");
  if (!roles.includes(profile.role)) redirect("/");
  return profile;
}