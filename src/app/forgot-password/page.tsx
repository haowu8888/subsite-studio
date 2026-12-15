import { redirect } from "next/navigation";
import { ForgotPasswordClient } from "@/components/auth/ForgotPasswordClient";
import { isMailEnabled } from "@/lib/mailer";
import { getPassLinks, isPassEnabled } from "@/lib/pass";

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  if (isPassEnabled()) {
    const links = getPassLinks();
    redirect(links ? `${links.centerUrl}login` : "/login");
  }
  if (!isMailEnabled()) redirect("/login");
  return <ForgotPasswordClient />;
}
