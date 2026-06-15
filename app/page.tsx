import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

export default async function Home() {
  const session = await auth();
  if (session?.user) {
    const role = session.user.role;
    if (role === "ADMIN" || role === "COORDINATOR") redirect("/admin/dashboard");
    else redirect("/volunteer/dashboard");
  }

  const missions = await prisma.medicalMission.findMany({
    where: { isActive: true },
    orderBy: { startDate: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-light via-white to-brand-muted">
      {/* Hero */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/dengo-gold.png" alt="Logo" className="h-7 sm:h-8 w-auto" />
            <img src="/dengo-wording.png" alt="Dengo" className="h-5 w-auto" />
          </div>
          <div className="flex gap-3">
            <Link href="/login" className="hidden sm:inline-block px-4 py-2 text-sm font-medium text-gray-700 hover:text-brand transition-colors">登入</Link>
            <Link href="/register" className="px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors" style={{ backgroundColor: '#C0A163' }}>立即報名</Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12">
        {/* Hero section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-gray-900 mb-4"></h1>
          {missions.length > 0 && (
            <p className="text-2xl font-semibold mb-4" style={{ color: '#C0A163' }}>
              {missions.map(m => m.name).join("・")}
            </p>
          )}
          <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">這裡從報名到活動期間給您最必要的支援</p>
          <div className="flex gap-4 justify-center">
            <Link href="/login" className="px-6 py-3 text-white font-medium rounded-xl transition-colors shadow-sm" style={{ backgroundColor: '#C0A163' }}>登入</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
