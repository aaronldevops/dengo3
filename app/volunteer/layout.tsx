import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { VolunteerNav } from "@/components/volunteer/nav";
import { prisma } from "@/lib/db";

export default async function VolunteerLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "ADMIN" || session.user.role === "COORDINATOR") redirect("/admin/dashboard");

  const me = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { englishNickname: true, permissions: true },
  });
  const displayName = me?.englishNickname || session.user.name || session.user.email || "";

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <VolunteerNav userName={displayName} permissions={me?.permissions ?? []} />
      <main className="flex-1 overflow-y-auto pt-14 pb-20 md:pt-0 md:pb-0">{children}</main>
    </div>
  );
}
