import { redirect } from "next/navigation";
import { hasAdminAccount } from "@/lib/auth";
import { safeInternalPath } from "@/lib/domain";
import { isMailEnabled } from "@/lib/mailer";
import { isPassEnabled } from "@/lib/pass";
import { RegisterFormClient } from "@/components/auth/RegisterFormClient";

export const dynamic = "force-dynamic";

interface RegisterPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const sp = await searchParams;
  const nextPath = safeInternalPath(sp.next, "/dashboard");

  if (isPassEnabled()) {
    redirect(
      `/auth/login${
        nextPath !== "/dashboard" ? `?next=${encodeURIComponent(nextPath)}` : ""
      }`
    );
  }

  const hasAdmin = await hasAdminAccount();
  return <RegisterFormClient hasAdmin={hasAdmin} emailVerification={isMailEnabled()} />;
}
