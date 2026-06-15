"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Megaphone, ImagePlus, X } from "lucide-react";

interface Announcement {
  id: string;
  title: string;
  content: string;
  imageUrls: string[];
  imageCaptions: string[];
  audience: string;
  recipientIds: string[];
  recipients?: string[];
  mission: { id: string; name: string } | null;
  isPublic: boolean;
  publishedAt: string;
  author: { name: string };
}

interface Mission { id: string; name: string; createdAt: string }
interface Recipient { id: string; label: string }
interface SearchResult { id: string; name: string; englishNickname: string | null; profession: string }

const choiceStyle = (checked: boolean) => checked
  ? { borderColor: '#C0A163', backgroundColor: '#FAF5EC', color: '#A8894E' }
  : { borderColor: '#e5e7eb', color: '#374151' };

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [selectedMission, setSelectedMission] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState({ title: "", content: "", isPublic: true, missionId: "", audience: "ALL" });
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [recipientQ, setRecipientQ] = useState("");
  const [suggestions, setSuggestions] = useState<SearchResult[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [captions, setCaptions] = useState<string[]>([]);
  const [editingCaption, setEditingCaption] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const [res, mres] = await Promise.all([fetch("/api/announcements"), fetch("/api/missions")]);
    if (res.ok) setItems(await res.json());
    if (mres.ok) {
      const ms: Mission[] = await mres.json();
      setMissions(ms);
      setSelectedMission(prev => {
        if (prev) return prev;
        const newest = [...ms].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
        return newest?.id ?? "";
      });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // 接收人搜尋（去抖動）
  useEffect(() => {
    if (form.audience !== "INDIVIDUAL" || !recipientQ.trim()) { setSuggestions([]); return; }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/volunteers/search?q=${encodeURIComponent(recipientQ.trim())}`);
      if (res.ok) setSuggestions(await res.json());
    }, 250);
    return () => clearTimeout(t);
  }, [recipientQ, form.audience]);

  function openAdd() {
    setEditing(null);
    setForm({ title: "", content: "", isPublic: true, missionId: selectedMission, audience: "ALL" });
    setRecipients([]); setRecipientQ(""); setSuggestions([]);
    setImages([]); setCaptions([]); setEditingCaption(null);
    setShowModal(true);
  }
  function openEdit(a: Announcement) {
    setEditing(a);
    setForm({ title: a.title, content: a.content, isPublic: a.isPublic, missionId: a.mission?.id ?? "", audience: a.audience || "ALL" });
    setRecipients((a.recipientIds || []).map((id, i) => ({ id, label: a.recipients?.[i] || id })));
    setRecipientQ(""); setSuggestions([]);
    const urls = a.imageUrls ?? [];
    setImages(urls);
    setCaptions(urls.map((_, i) => a.imageCaptions?.[i] ?? ""));
    setEditingCaption(null);
    setShowModal(true);
  }

  function addRecipient(s: SearchResult) {
    const label = s.englishNickname ? `${s.englishNickname}(${s.name})` : s.name;
    setRecipients(rs => rs.some(r => r.id === s.id) ? rs : [...rs, { id: s.id, label }]);
    setRecipientQ(""); setSuggestions([]);
  }
  function removeRecipient(id: string) {
    setRecipients(rs => rs.filter(r => r.id !== id));
  }

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    const fd = new FormData();
    for (const f of Array.from(files)) fd.append("files", f);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    setUploading(false);
    if (res.ok) {
      const data = await res.json();
      setImages(imgs => [...imgs, ...data.urls]);
      setCaptions(cs => [...cs, ...data.urls.map(() => "")]);
    } else {
      const data = await res.json().catch(() => null);
      alert(data?.error || "圖片上傳失敗");
    }
    e.target.value = "";
  }

  function removeImage(url: string) {
    const idx = images.indexOf(url);
    setImages(imgs => imgs.filter(x => x !== url));
    setCaptions(cs => cs.filter((_, i) => i !== idx));
  }
  function setCaption(i: number, value: string) {
    setCaptions(cs => cs.map((c, idx) => idx === i ? value : c));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (form.audience === "ALL" && !form.missionId) { alert("請選擇歸屬活動"); return; }
    if (form.audience === "INDIVIDUAL" && recipients.length === 0) { alert("請選擇至少一位接收人"); return; }
    const payload = {
      ...form,
      imageUrls: images,
      imageCaptions: captions,
      recipientIds: recipients.map(r => r.id),
    };
    if (editing) {
      await fetch("/api/announcements", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing.id, ...payload }) });
    } else {
      await fetch("/api/announcements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    }
    setShowModal(false);
    load();
  }

  async function del(id: string) {
    if (!confirm("確定要刪除此通知？")) return;
    await fetch("/api/announcements", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    load();
  }

  // 全體：依所選活動篩選；個人：一律顯示
  const filteredItems = items.filter(a => a.audience === "INDIVIDUAL" || a.mission?.id === selectedMission);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Megaphone className="w-6 h-6 text-brand" />
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">通知發送</h1>
        </div>
        <Button onClick={openAdd}><Plus className="w-4 h-4" /> 新增通知</Button>
      </div>

      <div className="mb-4">
        <select
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          value={selectedMission}
          onChange={e => setSelectedMission(e.target.value)}
        >
          <option value="">請選擇活動</option>
          {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>

      <div className="space-y-3">
        {filteredItems.length === 0 && <p className="text-center text-gray-400 py-16">尚無通知</p>}
        {filteredItems.map(a => (
          <Card key={a.id}>
            <CardContent className="py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h3 className="font-semibold text-gray-900">{a.title}</h3>
                    {a.audience === "INDIVIDUAL"
                      ? <Badge style={{ backgroundColor: "lab(93 -21.8 -5.72)", color: "#0f5f5a" }}>個人：{a.recipients?.join("、") || `${a.recipientIds.length} 人`}</Badge>
                      : <Badge variant="info">全體{a.mission ? `・${a.mission.name}` : ""}</Badge>}
                  </div>
                  <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{a.content}</p>
                  {a.imageUrls?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {a.imageUrls.map((url, i) => (
                        <img key={url} src={url} alt={`圖片 ${i + 1}`} className="w-16 h-16 object-cover rounded-lg border border-gray-200" />
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-gray-400 mt-2">{a.author.name} · {new Date(a.publishedAt).toLocaleDateString("zh-TW")}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(a)} className="p-1.5 text-gray-400 hover:text-brand"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => del(a.id)} className="p-1.5 text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? "編輯通知" : "發送對象"}>
        <form onSubmit={save} className="space-y-4">
          {/* 對象 */}
          <div>
            <div className="flex gap-2">
              {[{ v: "ALL", l: "全體" }, { v: "INDIVIDUAL", l: "個人" }].map(o => (
                <label key={o.v} className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm cursor-pointer" style={choiceStyle(form.audience === o.v)}>
                  <input type="radio" checked={form.audience === o.v} onChange={() => setForm(p => ({ ...p, audience: o.v }))} className="accent-[#C0A163]" />
                  {o.l}
                </label>
              ))}
            </div>
          </div>

          {form.audience === "ALL" ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">歸屬活動 <span className="text-red-500">*</span></label>
              <select
                className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                value={form.missionId}
                onChange={e => setForm(p => ({ ...p, missionId: e.target.value }))}
              >
                <option value="">請選擇活動</option>
                {missions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">接收人 <span className="text-red-500">*</span></label>
              {recipients.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {recipients.map(r => (
                    <span key={r.id} className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs" style={{ backgroundColor: '#FAF5EC', color: '#A8894E' }}>
                      {r.label}
                      <button type="button" onClick={() => removeRecipient(r.id)}><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              )}
              <div className="relative">
                <Input value={recipientQ} onChange={e => setRecipientQ(e.target.value)} placeholder="輸入姓名 / 英文暱稱 / 職稱搜尋" />
                {suggestions.length > 0 && (
                  <div className="absolute z-10 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-56 overflow-y-auto">
                    {suggestions.map(s => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => addRecipient(s)}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                      >
                        <span className="font-medium text-gray-800">{s.englishNickname ? `${s.englishNickname}(${s.name})` : s.name}</span>
                        {s.profession && <span className="text-xs text-gray-400 ml-2">{s.profession}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <Input placeholder="標題" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
          <Textarea rows={6} placeholder="內容" value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} required />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">圖片（可多張，第一張為預設圖）</label>
            <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
            <div className="flex flex-wrap gap-3">
              {images.map((url, i) => (
                <div key={url} className="w-24">
                  <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-gray-200 group">
                    <img src={url} alt={captions[i] || `圖片 ${i + 1}`} className="w-full h-full object-cover" />
                    {i === 0 && (
                      <span className="absolute bottom-0 left-0 right-0 text-center text-[10px] text-white py-0.5" style={{ backgroundColor: 'rgba(192,161,99,0.9)' }}>
                        預設圖
                      </span>
                    )}
                    <button type="button" onClick={() => removeImage(url)} className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-red-600 transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                  {editingCaption === i ? (
                    <input
                      autoFocus
                      defaultValue={captions[i]}
                      placeholder="圖片說明"
                      className="w-full mt-1 text-[10px] border-b border-dashed px-0.5 py-0.5 focus:outline-none"
                      style={{ borderBottomColor: '#C0A163' }}
                      onKeyDown={e => {
                        if (e.key === "Enter") { e.preventDefault(); setCaption(i, (e.target as HTMLInputElement).value.trim()); setEditingCaption(null); }
                        if (e.key === "Escape") setEditingCaption(null);
                      }}
                      onBlur={e => { setCaption(i, e.target.value.trim()); setEditingCaption(null); }}
                    />
                  ) : (
                    <p className="mt-1 text-[10px] text-gray-500 truncate cursor-text hover:text-gray-800" onClick={() => setEditingCaption(i)} title="點擊輸入圖片說明">
                      {captions[i] || <span className="text-gray-300">點擊加說明</span>}
                    </p>
                  )}
                </div>
              ))}
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-1 text-gray-400 hover:border-[#C0A163] hover:text-[#C0A163] transition-colors disabled:opacity-50">
                <ImagePlus className="w-6 h-6" />
                <span className="text-xs">{uploading ? "上傳中..." : "新增圖片"}</span>
              </button>
            </div>
          </div>
          {form.audience === "ALL" && (
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" checked={form.isPublic} onChange={e => setForm(p => ({ ...p, isPublic: e.target.checked }))} className="rounded" />
              公開給志工查看
            </label>
          )}
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>取消</Button>
            <Button type="submit">{editing ? "儲存" : "發送"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
