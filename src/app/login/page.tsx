import { redirect } from "next/navigation";
import { hasAdminAccount } from "@/lib/auth";
import { safeInternalPath } from "@/lib/domain";
import { isMailEnabled } from "@/lib/mailer";
import { isPassEnabled } from "@/lib/pass";
import { LoginFormClient } from "@/components/auth/LoginFormClient";
import { PassLoginCard } from "@/components/auth/PassLoginCard";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ next?: string; loginError?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const sp = await searchParams;
  const nextPath = safeInternalPath(sp.next, "/dashboard");

  if (isPassEnabled()) {
    if (!sp.loginError) {
      redirect(
        `/auth/login${
          nextPath !== "/dashboard" ? `?next=${encodeURIComponent(nextPath)}` : ""
        }`
      );
    }
    return <PassLoginCard error={sp.loginError} nextPath={nextPath} />;
  }

  const hasAdmin = await hasAdminAccount();
  return <LoginFormClient hasAdmin={hasAdmin} canResetPassword={isMailEnabled()} />;
}
