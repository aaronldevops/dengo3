"use client";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import Link from "next/link";
import { ArrowLeft, ImagePlus, X } from "lucide-react";

const COUNTRIES = [
  { value: "THAILAND_BORDER", label: "泰國邊境" },
  { value: "INDIA", label: "印度" },
  { value: "SRI_LANKA", label: "斯里蘭卡" },
  { value: "PHILIPPINES", label: "菲律賓" },
  { value: "NEPAL", label: "尼泊爾" },
  { value: "AFRICA", label: "非洲" },
  { value: "TAIWAN_RURAL", label: "台灣偏鄉" },
];

function toDateInput(iso: string) {
  return iso ? new Date(iso).toISOString().slice(0, 10) : "";
}

export default function EditMissionPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "", startDate: "", endDate: "",
    description: "", organizer: "", coOrganizer: "",
  });
  const [countries, setCountries] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/missions/${id}`)
      .then(r => {
        if (!r.ok) throw new Error("找不到活動");
        return r.json();
      })
      .then(m => {
        setForm({
          name: m.name,
          startDate: toDateInput(m.startDate),
          endDate: toDateInput(m.endDate),
          description: m.description ?? "",
          organizer: m.organizer,
          coOrganizer: m.coOrganizer ?? "",
        });
        setCountries(m.countries ?? []);
        setImages(m.imageUrls ?? []);
        setIsActive(m.isActive);
      })
      .catch(e => setError(e.message))
      .finally(() => setFetching(false));
  }, [id]);

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
  }

  function toggleCountry(value: string) {
    setCountries(c => c.includes(value) ? c.filter(x => x !== value) : [...c, value]);
  }

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    setError("");
    const fd = new FormData();
    for (const f of Array.from(files)) fd.append("files", f);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    setUploading(false);
    if (res.ok) {
      const data = await res.json();
      setImages(imgs => [...imgs, ...data.urls]);
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error || "圖片上傳失敗");
    }
    e.target.value = "";
  }

  function removeImage(url: string) {
    setImages(imgs => imgs.filter(x => x !== url));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (countries.length === 0) { setError("請至少選擇一個國別"); return; }
    setLoading(true);
    setError("");
    const res = await fetch(`/api/missions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, countries, imageUrls: images, isActive }),
    });
    setLoading(false);
    if (res.ok) {
      router.push("/admin/missions");
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error || "儲存失敗");
    }
  }

  if (fetching) {
    return <div className="p-8 max-w-2xl mx-auto text-gray-400 text-sm">載入中...</div>;
  }

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-6">
        <Link href="/admin/missions" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft className="w-4 h-4" /> 返回活動列表
        </Link>
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">編輯義診活動</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
        {error && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">活動名稱 <span className="text-red-500">*</span></label>
          <Input value={form.name} onChange={e => set("name", e.target.value)} required />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">國別（可多選） <span className="text-red-500">*</span></label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {COUNTRIES.map(c => {
              const checked = countries.includes(c.value);
              return (
                <label
                  key={c.value}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer transition-colors"
                  style={checked
                    ? { borderColor: '#C0A163', backgroundColor: '#FAF5EC', color: '#A8894E' }
                    : { borderColor: '#e5e7eb', color: '#374151' }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCountry(c.value)}
                    className="accent-[#C0A163]"
                  />
                  {c.label}
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">開始日期 <span className="text-red-500">*</span></label>
            <Input type="date" value={form.startDate} onChange={e => set("startDate", e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">結束日期 <span className="text-red-500">*</span></label>
            <Input type="date" value={form.endDate} onChange={e => set("endDate", e.target.value)} required />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">活動描述</label>
          <Textarea value={form.description} onChange={e => set("description", e.target.value)} rows={4} />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">主題圖片（可多張，第一張為預設圖）</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFiles}
            className="hidden"
          />
          <div className="flex flex-wrap gap-3">
            {images.map((url, i) => (
              <div key={url} className="relative w-24 h-24 rounded-lg overflow-hidden border border-gray-200 group">
                <img src={url} alt={`圖片 ${i + 1}`} className="w-full h-full object-cover" />
                {i === 0 && (
                  <span className="absolute bottom-0 left-0 right-0 text-center text-[10px] text-white py-0.5" style={{ backgroundColor: 'rgba(192,161,99,0.9)' }}>
                    預設圖
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeImage(url)}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-1 text-gray-400 hover:border-[#C0A163] hover:text-[#C0A163] transition-colors disabled:opacity-50"
            >
              <ImagePlus className="w-6 h-6" />
              <span className="text-xs">{uploading ? "上傳中..." : "新增圖片"}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">主辦單位 <span className="text-red-500">*</span></label>
            <Input value={form.organizer} onChange={e => set("organizer", e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">承辦單位</label>
            <Input value={form.coOrganizer} onChange={e => set("coOrganizer", e.target.value)} />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={e => setIsActive(e.target.checked)}
            className="accent-[#C0A163]"
          />
          開放報名中
        </label>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={loading} style={{ backgroundColor: '#C0A163' }}>
            {loading ? "儲存中..." : "儲存變更"}
          </Button>
          <Link href="/admin/missions">
            <Button type="button" variant="outline">取消</Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
