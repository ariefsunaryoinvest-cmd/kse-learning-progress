import { redirect } from "next/navigation";
import { getCurrentProfile, ROLE_HOME } from "@/lib/auth";

export default async function Home() {
  const profile = await getCurrentProfile();
  if (!profile || !profile.is_active) redirect("/login");
  redirect(ROLE_HOME[profile.role]);
}
