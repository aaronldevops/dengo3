"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Clock, MapPin, CalendarDays } from "lucide-react";
import { fmt } from "@/lib/utils";

interface Ev {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  location: string | null;
  description: string | null;
}

export function UpcomingEvents({ events }: { events: Ev[] }) {
  const [selected, setSelected] = useState<Ev | null>(null);
  const router = useRouter();

  return (
    <>
      {events.length === 0 ? <p className="text-sm text-gray-400">暫無活動</p> : (
        <ul className="space-y-3">
          {events.map(e => (
            <li key={e.id} className="pb-3 border-b border-gray-50 last:border-0 last:pb-0">
              <button type="button" onClick={() => setSelected(e)} className="block text-left w-full group">
                <p className="text-[17px] font-medium text-gray-800 group-hover:text-brand transition-colors">{e.title}</p>
                <p className="text-base text-gray-500 mt-0.5">{fmt(e.startAt)} {e.location && `· ${e.location}`}</p>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Link href="/volunteer/schedule" className="text-xs text-brand hover:underline mt-3 block">查看完整日程 →</Link>

      {selected && (
        <Modal open onClose={() => setSelected(null)} title={selected.title}>
          <div className="space-y-3 text-sm">
            <p className="flex items-center gap-2 text-gray-700"><Clock className="w-4 h-4 text-gray-400" />{fmt(selected.startAt)} – {fmt(selected.endAt)}</p>
            {selected.location && <p className="flex items-center gap-2 text-gray-700"><MapPin className="w-4 h-4 text-gray-400" />{selected.location}</p>}
            {selected.description && <p className="text-gray-600 whitespace-pre-wrap pt-1">{selected.description}</p>}
            <div className="pt-2">
              <Button onClick={() => router.push(`/volunteer/schedule?date=${selected.startAt.slice(0, 10)}&event=${selected.id}`)}>
                <CalendarDays className="w-4 h-4" /> 前往行事曆
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
