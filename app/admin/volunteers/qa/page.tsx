"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, CheckCircle } from "lucide-react";
import { MultiImageUploader } from "@/components/multi-image-uploader";

interface QA {
  id: string;
  subject: string;
  question: string;
  questionImageUrls: string[];
  questionImageCaptions: string[];
  answer: string | null;
  answerImageUrls: string[];
  answerImageCaptions: string[];
  isPublic: boolean;
  createdAt: string;
  asker: { name: string; email: string };
  answeredBy: { name: string } | null;
  answeredAt: string | null;
  mission: { id: string; name: string } | null;
}

const ANSWER_COLOR = "lab(40 2.33 -16.09)";

function QaMeta({ q }: { q: QA }) {
  return (
    <div className="flex flex-wrap items-center gap-2 mb-1">
      <Badge variant="info">{q.subject}</Badge>
      <span className="text-xs text-gray-400">{q.mission ? q.mission.name : "不分類"}</span>
    </div>
  );
}

function ImageThumbs({ urls, captions }: { urls: string[]; captions: string[] }) {
  if (!urls?.length) return null;
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {urls.map((url, i) => (
        <div key={url} className="w-16">
          <img src={url} alt={captions?.[i] || `圖片 ${i + 1}`} className="w-16 h-16 object-cover rounded-lg border border-gray-200" />
          {captions?.[i] && <p className="text-[10px] text-gray-400 mt-0.5 truncate text-center">{captions[i]}</p>}
        </div>
      ))}
    </div>
  );
}

export default function AdminQAPage() {
  const [items, setItems] = useState<QA[]>([]);
  const [missions, setMissions] = useState<{ id: string; name: string }[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [answering, setAnswering] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [aImages, setAImages] = useState<string[]>([]);
  const [aCaptions, setACaptions] = useState<string[]>([]);

  const load = useCallback(async () => {
    const [res, mres] = await Promise.all([fetch("/api/qa?all=1"), fetch("/api/missions")]);
    if (res.ok) setItems(await res.json());
    if (mres.ok) {
      const ms = await mres.json();
      setMissions(ms.map((m: { id: string; name: string }) => ({ id: m.id, name: m.name })));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filteredItems = filter === "ALL"
    ? items
    : filter === "NONE"
      ? items.filter(q => !q.mission)
      : items.filter(q => q.mission?.id === filter);

  async function submitAnswer(id: string) {
    await fetch("/api/qa", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, answer: answerText, isPublic, answerImageUrls: aImages, answerImageCaptions: aCaptions }),
    });
    setAnswering(null);
    setAnswerText("");
    setIsPublic(false);
    setAImages([]);
    setACaptions([]);
    load();
  }

  function startAnswer(q: QA) {
    setAnswering(q.id);
    setAnswerText("");
    setIsPublic(false);
    setAImages([]);
    setACaptions([]);
  }

  const unanswered = filteredItems.filter(q => !q.answer);
  const answered = filteredItems.filter(q => q.answer);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <MessageCircle className="w-6 h-6 text-brand" />
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">問答管理</h1>
        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          value={filter}
          onChange={e => setFilter(e.target.value)}
        >
          <option value="ALL">全部</option>
          <option value="NONE">不分類</option>
          {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        {unanswered.length > 0 && <Badge variant="warning">{unanswered.length} 待回覆</Badge>}
      </div>

      {unanswered.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">待回覆</h2>
          <div className="space-y-3">
            {unanswered.map(q => (
              <Card key={q.id} className="border-amber-200">
                <CardContent className="py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <QaMeta q={q} />
                      <p className="font-medium text-gray-900 text-sm">Q: {q.question}</p>
                      <ImageThumbs urls={q.questionImageUrls} captions={q.questionImageCaptions} />
                      <p className="text-xs text-gray-400 mt-1">{q.asker.name} ({q.asker.email}) · {new Date(q.createdAt).toLocaleDateString("zh-TW")}</p>
                      {answering === q.id && (
                        <div className="mt-3 space-y-2">
                          <Textarea rows={3} value={answerText} onChange={e => setAnswerText(e.target.value)} placeholder="輸入回覆..." />
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">圖片（可多張）</label>
                            <MultiImageUploader images={aImages} captions={aCaptions} onChange={(imgs, caps) => { setAImages(imgs); setACaptions(caps); }} />
                          </div>
                          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                            <input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} className="rounded" />
                            公開此問答給所有志工
                          </label>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => submitAnswer(q.id)} disabled={!answerText.trim()}>送出回覆</Button>
                            <Button size="sm" variant="outline" onClick={() => setAnswering(null)}>取消</Button>
                          </div>
                        </div>
                      )}
                    </div>
                    {answering !== q.id && (
                      <Button size="sm" variant="outline" onClick={() => startAnswer(q)}>回覆</Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">已回覆 ({answered.length})</h2>
        <div className="space-y-3">
          {answered.length === 0 && <p className="text-gray-400 text-sm">無已回覆問答</p>}
          {answered.map(q => (
            <Card key={q.id}>
              <CardContent className="py-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="min-w-0">
                    <QaMeta q={q} />
                    <p className="text-sm font-medium text-gray-900">Q: {q.question}</p>
                    <ImageThumbs urls={q.questionImageUrls} captions={q.questionImageCaptions} />
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0">
                    {q.isPublic && <Badge variant="info">公開</Badge>}
                    <Badge variant="success"><CheckCircle className="w-3 h-3 mr-0.5" />已回覆</Badge>
                  </div>
                </div>
                <div className="pl-4 border-l-2 mt-2" style={{ borderColor: ANSWER_COLOR }}>
                  <p className="text-sm" style={{ color: ANSWER_COLOR }}>A: {q.answer}</p>
                  <ImageThumbs urls={q.answerImageUrls} captions={q.answerImageCaptions} />
                  {q.answeredBy && <p className="text-xs text-gray-400 mt-0.5">— {q.answeredBy.name}</p>}
                </div>
                <p className="text-xs text-gray-400 mt-2">{q.asker.name} · {new Date(q.createdAt).toLocaleDateString("zh-TW")}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
