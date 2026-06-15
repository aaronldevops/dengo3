import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/nav";
import { getAccess } from "@/lib/access";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const access = await getAccess();
  // 管理員或具任一授權的志工可進入後台
  if (!access.isAdmin && access.permissions.length === 0) redirect("/volunteer/dashboard");

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminNav userName={session.user.name ?? session.user.email ?? ""} isAdmin={access.isAdmin} permissions={access.permissions} />
      <main className="flex-1 overflow-y-auto bg-gray-50 pt-14 md:pt-0">{children}</main>
    </div>
  );
}
