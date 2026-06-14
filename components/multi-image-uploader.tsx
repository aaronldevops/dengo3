"use client";
import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";

interface Props {
  images: string[];
  captions: string[];
  onChange: (images: string[], captions: string[]) => void;
}

export function MultiImageUploader({ images, captions, onChange }: Props) {
  const [uploading, setUploading] = useState(false);
  const [editingCaption, setEditingCaption] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      onChange([...images, ...data.urls], [...captions, ...data.urls.map(() => "")]);
    } else {
      const data = await res.json().catch(() => null);
      alert(data?.error || "圖片上傳失敗");
    }
    e.target.value = "";
  }

  function removeImage(i: number) {
    onChange(images.filter((_, idx) => idx !== i), captions.filter((_, idx) => idx !== i));
  }

  function setCaption(i: number, value: string) {
    onChange(images, captions.map((c, idx) => idx === i ? value : c));
  }

  return (
    <>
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
              <button
                type="button"
                onClick={() => removeImage(i)}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
              >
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
              <p
                className="mt-1 text-[10px] text-gray-500 truncate cursor-text hover:text-gray-800"
                onClick={() => setEditingCaption(i)}
                title="點擊輸入圖片說明"
              >
                {captions[i] || <span className="text-gray-300">點擊加說明</span>}
              </p>
            )}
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
    </>
  );
}
