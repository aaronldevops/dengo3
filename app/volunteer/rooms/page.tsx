"use client";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { BedDouble, MapPin, Users } from "lucide-react";
import { fmtDate } from "@/lib/utils";

interface Roommate { name: string; passportName: string | null }
interface Assignment {
  id: string;
  checkIn: string | null;
  checkOut: string | null;
  room: { roomNumber: string | null; type: string; hotelName: string | null; hotelAddress: string | null };
  roommates: Roommate[];
}

function nights(a?: string | null, b?: string | null) {
  if (!a || !b) return 0;
  return Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000));
}

export default function VolunteerRoomsPage() {
  const [items, setItems] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/volunteer/rooms").then(r => r.json()).then(d => setItems(Array.isArray(d) ? d : [])).finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <BedDouble className="w-6 h-6 text-brand" />
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">住宿分配</h1>
      </div>

      {loading ? (
        <p className="text-gray-400 text-sm">載入中...</p>
      ) : items.length === 0 ? (
        <p className="text-center text-gray-400 py-20">尚未分配住宿或已自行辦理</p>
      ) : (
        <div className="space-y-4">
          {items.map(a => (
            <Card key={a.id}>
              <CardContent className="py-4">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-gray-900">{a.room.hotelName || "（未指定飯店）"}</span>
                  <span className="text-sm text-gray-500">房號 {a.room.roomNumber || "--"}・{a.room.type}</span>
                </div>
                {a.room.hotelAddress && (
                  <p className="text-xs text-gray-400 flex items-center gap-1 mb-2"><MapPin className="w-3 h-3" />{a.room.hotelAddress}</p>
                )}
                {a.checkIn && a.checkOut && (
                  <p className="text-sm text-gray-600">
                    入住 {fmtDate(a.checkIn)} ～ 退房 {fmtDate(a.checkOut)}（{nights(a.checkIn, a.checkOut)} 晚）
                  </p>
                )}
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <p className="text-xs font-medium text-gray-500 flex items-center gap-1 mb-1"><Users className="w-3.5 h-3.5" />同房夥伴</p>
                  {a.roommates.length === 0 ? (
                    <p className="text-sm text-gray-400">目前只有您一位</p>
                  ) : (
                    <ul className="space-y-1">
                      {a.roommates.map((m, i) => (
                        <li key={i} className="text-sm text-gray-800">
                          {m.name}{m.passportName && <span className="text-gray-400 ml-2">{m.passportName}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
