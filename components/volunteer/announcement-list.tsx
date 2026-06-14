"use client";
import { useMemo, useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnnouncementCarousel } from "@/components/announcement-carousel";

interface Announcement {
  id: string;
  title: string;
  content: string;
  imageUrls: string[];
  imageCaptions: string[];
  publishedAt: string;
  audience: string;
  mission: { id: string; name: string } | null;
}

export function AnnouncementsCard({ announcements }: { announcements: Announcement[] }) {
  const [lightbox, setLightbox] = useState<{ url: string; caption: string } | null>(null);
  const [missionIdx, setMissionIdx] = useState(0);
  const [index, setIndex] = useState(0);
  const [newestFirst, setNewestFirst] = useState(false);
  const [tab, setTab] = useState<"public" | "individual">("public");
  const touchStartX = useRef<number | null>(null);

  // 上方活動切換：只列有大會通知的活動
  const missions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const a of announcements) {
      if (a.audience !== "INDIVIDUAL" && a.mission && !seen.has(a.mission.id)) seen.set(a.mission.id, a.mission.name);
    }
    return [...seen.entries()].map(([id, name]) => ({ id, name }));
  }, [announcements]);

  const safeMissionIdx = missions.length ? missionIdx % missions.length : 0;
  const currentMission = missions[safeMissionIdx];
  const filtered = tab === "individual"
    ? announcements.filter(a => a.audience === "INDIVIDUAL")
    : currentMission
      ? announcements.filter(a => a.audience !== "INDIVIDUAL" && a.mission?.id === currentMission.id)
      : announcements.filter(a => a.audience !== "INDIVIDUAL");
  const list = [...filtered].sort((a, b) => {
    const diff = new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
    return newestFirst ? -diff : diff;
  });
  const count = list.length;
  const safeIndex = Math.min(index, Math.max(count - 1, 0));

  function switchMission(dir: 1 | -1) {
    if (missions.length <= 1) return;
    setMissionIdx(i => (i + dir + missions.length) % missions.length);
    setIndex(0);
  }

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }

  function onTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 50) return;
    if (delta < 0) setIndex(i => Math.min(i + 1, count - 1));
    else setIndex(i => Math.max(i - 1, 0));
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CardTitle>通知</CardTitle>
            <button
              type="button"
              onClick={() => { setNewestFirst(v => !v); setIndex(0); }}
              className="flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full border transition-colors"
              style={newestFirst
                ? { borderColor: '#C0A163', backgroundColor: '#FAF5EC', color: '#A8894E' }
                : { borderColor: '#e5e7eb', color: '#9ca3af' }}
              title={newestFirst ? "目前：最新優先" : "目前：依時間順序"}
            >
              最新
              <span
                className="relative inline-block w-7 h-4 rounded-full transition-colors"
                style={{ backgroundColor: newestFirst ? '#C0A163' : '#d1d5db' }}
              >
                <span
                  className="absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all"
                  style={{ left: newestFirst ? '14px' : '2px' }}
                />
              </span>
            </button>
          </div>
          {tab === "public" && currentMission && (
            <div className="flex items-center gap-1 min-w-0">
              {missions.length > 1 && (
                <button type="button" onClick={() => switchMission(-1)} className="p-1 text-gray-400 hover:text-gray-700">
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
              <span className="text-sm font-medium truncate" style={{ color: '#A8894E' }}>{currentMission.name}</span>
              {missions.length > 1 && (
                <button type="button" onClick={() => switchMission(1)} className="p-1 text-gray-400 hover:text-gray-700">
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
        {/* 公告 / 個人 活頁 */}
        <div className="flex gap-1 border-b border-gray-200 mt-3">
          {[{ k: "public" as const, l: "公告" }, { k: "individual" as const, l: "個人" }].map(t => (
            <button
              key={t.k}
              type="button"
              onClick={() => { setTab(t.k); setIndex(0); }}
              className="px-4 py-1.5 text-sm font-medium -mb-px border-b-2 transition-colors"
              style={tab === t.k
                ? { borderBottomColor: '#C0A163', color: '#A8894E' }
                : { borderBottomColor: 'transparent', color: '#6b7280' }}
            >
              {t.l}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {count === 0 ? (
          <p className="text-sm text-gray-400">暫無公告</p>
        ) : (
          <>
            <div className="overflow-hidden" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
              <div
                className="flex transition-transform duration-300 ease-out"
                style={{ transform: `translateX(-${safeIndex * 100}%)` }}
              >
                {list.map(a => (
                  <div key={a.id} className="w-full flex-shrink-0">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-lg font-medium text-gray-800">{a.title}</p>
                        <p className="text-base text-gray-500 mt-0.5 whitespace-pre-wrap">{a.content}</p>
                        <p className="text-xs text-gray-400 mt-2">發佈於 {new Date(a.publishedAt).toLocaleDateString("zh-TW")}</p>
                      </div>
                      {a.imageUrls?.length > 0 && (
                        <div className="w-full sm:w-1/3 flex-shrink-0">
                          <AnnouncementCarousel
                            images={a.imageUrls}
                            captions={a.imageCaptions}
                            alt={a.title}
                            onImageClick={(url, caption) => setLightbox({ url, caption })}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 多則公告切換圓點 */}
            {count > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                {list.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setIndex(i)}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${i === safeIndex ? "bg-gray-800" : "bg-gray-300 hover:bg-gray-500"}`}
                    aria-label={`第 ${i + 1} 則公告`}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </CardContent>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 p-6 cursor-zoom-out"
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/40 transition-colors"
            onClick={() => setLightbox(null)}
          >
            <X className="w-5 h-5" />
          </button>
          <img src={lightbox.url} alt={lightbox.caption || "放大圖片"} className="max-w-full max-h-[85vh] rounded-xl object-contain" />
          {lightbox.caption && <p className="text-white/90 text-sm mt-3">{lightbox.caption}</p>}
        </div>
      )}
    </Card>
  );
}
