"use client";
import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Bell } from "lucide-react";
import { fmtDate } from "@/lib/utils";

interface Notif {
  id: string;
  title: string;
  content: string;
  audience: string;
  publishedAt: string;
  mission: { name: string } | null;
}

export function NewNotificationsCard({ notifications }: { notifications: Notif[] }) {
  const [open, setOpen] = useState(false);
  const individual = notifications.filter(n => n.audience === "INDIVIDUAL");
  const mass = notifications.filter(n => n.audience !== "INDIVIDUAL");

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-xl p-4 border text-left transition-shadow hover:shadow-md"
        style={{ borderColor: "#C0A163", backgroundColor: "#FAF5EC" }}
      >
        <div className="flex items-center gap-1.5 mb-1">
          <Bell className="w-3.5 h-3.5" style={{ color: "#A8894E" }} />
          <p className="text-xs font-medium" style={{ color: "#A8894E" }}>新通知</p>
        </div>
        <p className="text-sm font-semibold text-gray-700">個人 {individual.length} 則</p>
        <p className="text-sm font-semibold text-gray-700">大會 {mass.length} 則</p>
      </button>

      {open && (
        <Modal open onClose={() => setOpen(false)} title="新通知">
          <div className="space-y-3">
            {notifications.length === 0 ? (
              <p className="text-center text-gray-400 py-8 text-sm">目前沒有通知</p>
            ) : (
              notifications.map(n => (
                <div key={n.id} className="border border-gray-100 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    {n.audience === "INDIVIDUAL"
                      ? <Badge style={{ backgroundColor: "lab(93 -21.8 -5.72)", color: "#0f5f5a" }}>個人</Badge>
                      : <Badge variant="info">大會{n.mission ? `・${n.mission.name}` : ""}</Badge>}
                    <h3 className="text-sm font-semibold text-gray-900">{n.title}</h3>
                  </div>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">{n.content}</p>
                  <p className="text-xs text-gray-400 mt-1.5">{fmtDate(n.publishedAt)}</p>
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
