import { redirect } from "next/navigation";
import { ForgotPasswordClient } from "@/components/auth/ForgotPasswordClient";
import { isMailEnabled } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  if (!isMailEnabled()) redirect("/login");
  return <ForgotPasswordClient />;
}
