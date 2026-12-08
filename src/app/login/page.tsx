import { hasAdminAccount } from "@/lib/auth";
import { LoginFormClient } from "@/components/auth/LoginFormClient";
import { isMailEnabled } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const hasAdmin = await hasAdminAccount();
  return <LoginFormClient hasAdmin={hasAdmin} canResetPassword={isMailEnabled()} />;
}
