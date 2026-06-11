import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { VolunteerNav } from "@/components/volunteer/nav";

export default async function VolunteerLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "ADMIN" || session.user.role === "COORDINATOR") redirect("/admin/dashboard");

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <VolunteerNav userName={session.user.name ?? session.user.email ?? ""} />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
