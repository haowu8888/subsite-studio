import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function AdminPlatformAiRedirectPage() {
  redirect("/dashboard/settings?tab=platform");
}
