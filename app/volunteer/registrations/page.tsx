"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { MapPin, Calendar } from "lucide-react";

const COUNTRY_LABELS: Record<string, string> = {
  THAILAND_BORDER: "泰國邊境",
  INDIA: "印度",
  SRI_LANKA: "斯里蘭卡",
  PHILIPPINES: "菲律賓",
  NEPAL: "尼泊爾",
  AFRICA: "非洲",
  TAIWAN_RURAL: "台灣偏鄉",
};

const statusLabel: Record<string, string> = { UNCONFIRMED: "待確認", PENDING: "尚未提供航班資訊", APPROVED: "確認出發", CANCELLED: "取消報名", REJECTED: "取消報名" };
const statusVariant: Record<string, "pink" | "muted" | "warning" | "success" | "danger"> = { UNCONFIRMED: "pink", PENDING: "warning", APPROVED: "success", CANCELLED: "muted", REJECTED: "muted" };

interface Registration {
  id: string;
  status: string;
  mission: {
    id: string;
    name: string;
    countries: string[];
    startDate: string;
    endDate: string;
    imageUrls: string[];
    organizer: string;
  };
}

export default function RegistrationsPage() {
  const [regs, setRegs] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/profile")
      .then(r => r.json())
      .then(data => setRegs(data.missionRegistrations || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto">
      <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">已報名</h1>
      <p className="text-sm text-gray-500 mb-6">點選活動卡片可編輯航班與報名資料</p>

      {loading ? (
        <p className="text-gray-400 text-sm">載入中...</p>
      ) : regs.length === 0 ? (
        <p className="text-center text-gray-400 py-20">尚未報名任何義診活動</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {regs.map(r => (
            <Link key={r.id} href={`/volunteer/registrations/${r.id}`} className="block bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              {r.mission.imageUrls?.length > 0 ? (
                <img src={r.mission.imageUrls[0]} alt={r.mission.name} className="w-full h-40 object-cover object-top" />
              ) : (
                <div className="w-full h-40 flex items-center justify-center" style={{ backgroundColor: '#FAF5EC' }}>
                  <img src="/dengo-gold.png" alt="" className="h-16 w-auto opacity-40" />
                </div>
              )}
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold text-gray-900">{r.mission.name}</h2>
                  <Badge variant={statusVariant[r.status]}>{statusLabel[r.status]}</Badge>
                </div>
                <div className="space-y-1.5 text-sm text-gray-600 mt-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-gray-400" />
                    {r.mission.countries.map(c => COUNTRY_LABELS[c]).join("、")}
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    {new Date(r.mission.startDate).toLocaleDateString("zh-TW")} ～ {new Date(r.mission.endDate).toLocaleDateString("zh-TW")}
                  </div>
                </div>
                <p className="mt-3 pt-3 border-t border-gray-50 text-xs text-gray-400">主辦：{r.mission.organizer}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
