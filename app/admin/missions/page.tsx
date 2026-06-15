"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, MapPin, Calendar, Users, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const COUNTRY_LABELS: Record<string, string> = {
  THAILAND_BORDER: "泰國邊境",
  INDIA: "印度",
  SRI_LANKA: "斯里蘭卡",
  PHILIPPINES: "菲律賓",
  NEPAL: "尼泊爾",
  AFRICA: "非洲",
  TAIWAN_RURAL: "台灣偏鄉",
};

type Mission = {
  id: string;
  name: string;
  countries: string[];
  startDate: string;
  endDate: string;
  organizer: string;
  coOrganizer?: string;
  imageUrls: string[];
  isActive: boolean;
  _count: { registrations: number; groups: number };
};

export default function MissionsPage() {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/missions").then(r => r.json()).then(setMissions).finally(() => setLoading(false));
  }, []);

  async function deleteMission(id: string) {
    if (!confirm("確定刪除此活動？")) return;
    await fetch(`/api/missions/${id}`, { method: "DELETE" });
    setMissions(m => m.filter(x => x.id !== id));
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">義診活動</h1>
          <p className="text-sm text-gray-500 mt-1">管理所有義診活動，分組與住宿依活動分別設定</p>
        </div>
        <Link href="/admin/missions/new">
          <Button style={{ backgroundColor: '#C0A163' }}>
            <Plus className="w-4 h-4" />
            建立義診活動
          </Button>
        </Link>
      </div>

      {loading ? (
        <p className="text-gray-400 text-sm">載入中...</p>
      ) : missions.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-lg mb-2">尚無義診活動</p>
          <Link href="/admin/missions/new" className="text-sm underline" style={{ color: '#C0A163' }}>建立第一個活動</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {missions.map(m => (
            <div key={m.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              {m.imageUrls?.length > 0 ? (
                <img src={m.imageUrls[0]} alt={m.name} className="w-full h-40 object-cover object-top" />
              ) : (
                <div className="w-full h-40 flex items-center justify-center" style={{ backgroundColor: '#FAF5EC' }}>
                  <img src="/dengo-gold.png" alt="" className="h-16 w-auto opacity-40" />
                </div>
              )}
              <div className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${m.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                    {m.isActive ? "開放中" : "已關閉"}
                  </span>
                  <h2 className="text-base font-semibold text-gray-900 mt-1">{m.name}</h2>
                </div>
                <div className="flex gap-1">
                  <Link href={`/admin/missions/${m.id}/edit`}>
                    <button className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100">
                      <Pencil className="w-4 h-4" />
                    </button>
                  </Link>
                  <button onClick={() => deleteMission(m.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="space-y-1.5 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  {m.countries.map(c => COUNTRY_LABELS[c]).join("、")}
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-gray-400" />
                  {new Date(m.startDate).toLocaleDateString("zh-TW")} ～ {new Date(m.endDate).toLocaleDateString("zh-TW")}
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-gray-400" />
                  {m._count.registrations} 位志工・{m._count.groups} 個分組
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-50 text-xs text-gray-400">
                主辦：{m.organizer}{m.coOrganizer && `・承辦：${m.coOrganizer}`}
              </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
