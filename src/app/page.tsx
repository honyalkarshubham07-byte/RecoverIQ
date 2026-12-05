import { redirect } from "next/navigation";
import { getProfile, HOME_BY_ROLE } from "@/lib/auth";

export default async function Home() {
  const profile = await getProfile();
  if (!profile) redirect("/auth/no-access");
  redirect(HOME_BY_ROLE[profile.role]);
}