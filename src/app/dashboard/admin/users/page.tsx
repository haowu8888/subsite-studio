import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listUsersForAdmin } from "@/lib/admin-users";
import { isPassEnabled } from "@/lib/pass";
import { getPassUiState } from "@/lib/pass/ui";
import { Navbar } from "@/components/Navbar";
import { AdminUsersClient } from "@/components/dashboard/AdminUsersClient";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  if (isPassEnabled()) {
    redirect("/dashboard");
  }
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard/admin/users");
  }
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const [serializedUsers, pass] = await Promise.all([
    listUsersForAdmin(),
    getPassUiState(user),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} pass={pass} />
      <AdminUsersClient
        initialUsers={serializedUsers}
        currentUserId={user.id}
      />
    </div>
  );
}
