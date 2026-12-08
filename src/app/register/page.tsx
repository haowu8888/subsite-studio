import { hasAdminAccount } from "@/lib/auth";
import { RegisterFormClient } from "@/components/auth/RegisterFormClient";
import { isMailEnabled } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const hasAdmin = await hasAdminAccount();
  return <RegisterFormClient hasAdmin={hasAdmin} emailVerification={isMailEnabled()} />;
}
