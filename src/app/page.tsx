import { redirect } from "next/navigation";
import { getOwner } from "@/lib/auth";
import { OrbitShell } from "@/components/orbit-shell";
export const dynamic = "force-dynamic";
export default async function Home() {
  const owner = await getOwner();
  if (!owner) redirect("/login");
  return <OrbitShell displayName={owner.profile.display_name} />;
}
