"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, CheckCircle, Plus, ImagePlus, Pencil, Trash2 } from "lucide-react";
import { MultiImageUploader } from "@/components/multi-image-uploader";
import { StatusMessage } from "@/components/ui/status-message";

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
  asker: { name: string };
  answeredBy: { name: string } | null;
  answeredAt: string | null;
  mission: { id: string; name: string } | null;
  mine?: boolean;
}

interface Mission { id: string; name: string }

const ANSWER_COLOR = "lab(40 2.33 -16.09)";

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

export default function QAPage() {
  const [items, setItems] = useState<QA[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [filterMission, setFilterMission] = useState<string>("ALL"); // "ALL"=不分類顯示全部，否則為 missionId
  const [subject, setSubject] = useState("全活動");
  const [formMission, setFormMission] = useState<string>(""); // "" = 不分類
  const [question, setQuestion] = useState("");
  const [qImages, setQImages] = useState<string[]>([]);
  const [qCaptions, setQCaptions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showImages, setShowImages] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editFields, setEditFields] = useState({ subject: "", question: "" });

  function startEdit(q: QA) {
    setEditId(q.id);
    setEditFields({ subject: q.subject, question: q.question });
  }
  async function saveEdit() {
    if (!editId) return;
    await fetch("/api/qa", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editId, subject: editFields.subject, question: editFields.question }) });
    setEditId(null);
    load();
  }
  async function delQuestion(id: string) {
    if (!confirm("確定刪除這則提問？")) return;
    await fetch("/api/qa", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  const load = useCallback(async () => {
    const [qaRes, profileRes] = await Promise.all([
      fetch("/api/qa"),
      fetch("/api/profile"),
    ]);
    if (qaRes.ok) setItems(await qaRes.json());
    if (profileRes.ok) {
      const data = await profileRes.json();
      const regs = (data.missionRegistrations || []) as { joinedAt: string; mission: Mission }[];
      const sorted = [...regs].sort((a, b) => new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime());
      const seen = new Map<string, string>();
      for (const r of sorted) if (r.mission && !seen.has(r.mission.id)) seen.set(r.mission.id, r.mission.name);
      const list = [...seen.entries()].map(([id, name]) => ({ id, name }));
      setMissions(list);
      // 預設選擇報名的最新活動
      if (list.length > 0) {
        setFilterMission(prev => prev === "ALL" ? list[0].id : prev);
        setFormMission(prev => prev || list[0].id);
      }
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setSubmitting(true);
    const res = await fetch("/api/qa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, subject, missionId: formMission || null, questionImageUrls: qImages, questionImageCaptions: qCaptions }),
    });
    setSubmitting(false);
    if (res.ok) {
      setQuestion("");
      setQImages([]);
      setQCaptions([]);
      setShowImages(false);
      setShowForm(false);
      setMsg("已送出，等候管理員回覆");
      load();
    } else {
      setMsg("送出失敗");
    }
  }

  const visible = filterMission === "ALL"
    ? items
    : items.filter(q => q.mission?.id === filterMission);

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <MessageCircle className="w-6 h-6 text-brand" />
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">立即溝通</h1>
        <button
          type="button"
          onClick={() => { setShowForm(v => !v); setShowImages(false); setMsg(""); }}
          className="ml-1 flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white rounded-lg transition-colors"
          style={{ backgroundColor: '#C0A163' }}
        >
          <Plus className="w-4 h-4" /> 提出問題
        </button>
      </div>

      {/* Mission filter buttons */}
      <div className="flex flex-wrap gap-2 mb-6">
        {missions.map(m => (
          <button
            key={m.id}
            type="button"
            onClick={() => setFilterMission(m.id)}
            className="px-4 py-2 text-sm font-medium rounded-full border transition-colors"
            style={filterMission === m.id
              ? { borderColor: '#C0A163', backgroundColor: '#FAF5EC', color: '#A8894E' }
              : { borderColor: '#e5e7eb', color: '#6b7280' }}
          >
            {m.name}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFilterMission("ALL")}
          className="px-4 py-2 text-sm font-medium rounded-full border transition-colors"
          style={filterMission === "ALL"
            ? { borderColor: '#C0A163', backgroundColor: '#FAF5EC', color: '#A8894E' }
            : { borderColor: '#e5e7eb', color: '#6b7280' }}
        >
          不分類
        </button>
      </div>

      {/* Submit form */}
      {showForm && (
      <Card className="mb-8">
        <CardHeader><CardTitle>問題與建議</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">主題</label>
                <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="全活動" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">活動</label>
                <select
                  className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  value={formMission}
                  onChange={e => setFormMission(e.target.value)}
                >
                  {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  <option value="">不分類</option>
                </select>
              </div>
            </div>
            <Textarea
              rows={3}
              placeholder="請輸入您的問題或建議..."
              value={question}
              onChange={e => setQuestion(e.target.value)}
            />
            <div>
              {showImages || qImages.length > 0 ? (
                <>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">圖片（可多張）</label>
                  <MultiImageUploader images={qImages} captions={qCaptions} onChange={(imgs, caps) => { setQImages(imgs); setQCaptions(caps); }} />
                </>
              ) : (
                <Button type="button" variant="outline" size="sm" onClick={() => setShowImages(true)}>
                  <ImagePlus className="w-4 h-4" /> 加入圖片
                </Button>
              )}
            </div>
            <div className="flex items-center gap-4">
              <Button type="submit" disabled={submitting || !question.trim()}>
                {submitting ? "送出中..." : "送出"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>取消</Button>
              <StatusMessage message={msg} />
            </div>
          </form>
        </CardContent>
      </Card>
      )}

      {msg && !showForm && <div className="mb-4"><StatusMessage message={msg} /></div>}

      {/* Q&A list */}
      <div className="space-y-4">
        {visible.length === 0 ? (
          <p className="text-center text-gray-400 py-8">尚無問答記錄</p>
        ) : (
          visible.map(q => (
            <Card key={q.id}>
              <CardContent className="py-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge variant="info">{q.subject}</Badge>
                      {q.mission && <span className="text-xs text-gray-400">{q.mission.name}</span>}
                    </div>
                    {editId === q.id ? (
                      <div className="space-y-2">
                        <Input value={editFields.subject} onChange={e => setEditFields(p => ({ ...p, subject: e.target.value }))} placeholder="主題" />
                        <Textarea rows={3} value={editFields.question} onChange={e => setEditFields(p => ({ ...p, question: e.target.value }))} placeholder="問題內容" />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={saveEdit} disabled={!editFields.question.trim()}>儲存</Button>
                          <Button size="sm" variant="outline" onClick={() => setEditId(null)}>取消</Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm font-medium text-gray-900">Q: {q.question}</p>
                        <ImageThumbs urls={q.questionImageUrls} captions={q.questionImageCaptions} />
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {q.isPublic && <Badge variant="success">公開</Badge>}
                    {q.answer ? <Badge variant="success"><CheckCircle className="w-3 h-3 mr-0.5" />已回覆</Badge> : <Badge variant="warning">待回覆</Badge>}
                    {q.mine && !q.answer && editId !== q.id && (
                      <>
                        <button onClick={() => startEdit(q)} title="編輯" className="p-1 text-gray-400 hover:text-brand"><Pencil className="w-3.5 h-3.5" /></button>
                        <button onClick={() => delQuestion(q.id)} title="刪除" className="p-1 text-gray-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                      </>
                    )}
                  </div>
                </div>
                {q.answer && (
                  <div className="mt-3 pl-4 border-l-2" style={{ borderColor: ANSWER_COLOR }}>
                    <p className="text-sm" style={{ color: ANSWER_COLOR }}>A: {q.answer}</p>
                    <ImageThumbs urls={q.answerImageUrls} captions={q.answerImageCaptions} />
                    {q.answeredBy && (
                      <p className="text-xs text-gray-400 mt-1">— {q.answeredBy.name} · {new Date(q.answeredAt!).toLocaleDateString("zh-TW")}</p>
                    )}
                  </div>
                )}
                <p className="text-xs text-gray-400 mt-2">{q.asker.name} · {new Date(q.createdAt).toLocaleDateString("zh-TW")}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
