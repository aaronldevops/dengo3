import { prisma } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { fmt } from "@/lib/utils";
import { Calendar, MapPin, Clock } from "lucide-react";

const typeColors: Record<string, "info" | "success" | "warning" | "danger" | "default"> = {
  General: "default",
  Training: "info",
  Meeting: "warning",
  Activity: "success",
  Ceremony: "danger",
};

export default async function SchedulePage() {
  const events = await prisma.event.findMany({
    where: { isPublic: true },
    orderBy: { startAt: "asc" },
  });

  const grouped = events.reduce<Record<string, typeof events>>((acc, e) => {
    const day = new Date(e.startAt).toLocaleDateString("zh-TW", { year: "numeric", month: "long", day: "numeric", weekday: "long" });
    if (!acc[day]) acc[day] = [];
    acc[day].push(e);
    return acc;
  }, {});

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Calendar className="w-6 h-6 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-900">活動日程表</h1>
      </div>

      {events.length === 0 ? (
        <div className="text-center py-16 text-gray-400">尚無活動安排</div>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([day, dayEvents]) => (
            <div key={day}>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-px flex-1 bg-gray-200" />
                <span className="text-sm font-medium text-gray-500 px-3">{day}</span>
                <div className="h-px flex-1 bg-gray-200" />
              </div>
              <div className="space-y-3">
                {dayEvents.map(e => (
                  <Card key={e.id}>
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant={typeColors[e.type] || "default"}>{e.type}</Badge>
                            <h3 className="text-sm font-semibold text-gray-900">{e.title}</h3>
                          </div>
                          {e.description && <p className="text-sm text-gray-500 mt-1">{e.description}</p>}
                          <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{fmt(e.startAt)} – {fmt(e.endAt)}</span>
                            {e.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{e.location}</span>}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
