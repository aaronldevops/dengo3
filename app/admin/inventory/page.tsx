"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { MultiImageUploader } from "@/components/multi-image-uploader";
import { Plus, Trash2, Package, Search, ImagePlus, Image as ImageIcon, X, PenLine } from "lucide-react";

interface Item {
  id: string;
  category: string | null;
  nameZh: string;
  nameEn: string | null;
  licenseNo: string | null;
  spec: string | null;
  packUnit: string | null;
  totalQty: string | null;
  thaiQty: string | null;
  fromTaiwanQty: string | null;
  manufacturer: string | null;
  doctor: string | null;
  medicalOrder: string | null;
  quickMark: string | null;
  expiry: string | null;
  remarks: string | null;
  custodian: string | null;
  shelf: string | null;
  sponsor: string | null;
  imageUrls: string[];
  imageCaptions: string[];
}

const COLS: { key: keyof Item; label: string; w: string; sep?: boolean; sepStrong?: boolean; max?: number }[] = [
  { key: "nameZh", label: "項目", w: "min-w-[160px]" },
  { key: "totalQty", label: "總數", w: "min-w-[90px]" },
  { key: "remarks", label: "備註", w: "min-w-[130px]" },
  { key: "custodian", label: "保管", w: "min-w-[90px]", sep: true },
  { key: "shelf", label: "架位", w: "w-px" },
  { key: "medicalOrder", label: "醫囑", w: "min-w-[120px]" },
  { key: "quickMark", label: "快速記號", w: "min-w-[100px]", sep: true },
  { key: "doctor", label: "登記醫師", w: "w-px" },
  { key: "nameEn", label: "英文名", w: "min-w-[200px]", max: 30 },
  { key: "spec", label: "劑型/規格", w: "min-w-[160px]" },
  { key: "packUnit", label: "包裝單位", w: "w-px" },
  { key: "category", label: "分類", w: "w-px" },
  { key: "thaiQty", label: "泰國團數量", w: "w-px", sepStrong: true },
  { key: "fromTaiwanQty", label: "台灣攜帶", w: "w-px" },
  { key: "expiry", label: "保存期限", w: "w-px" },
  { key: "sponsor", label: "贊助人", w: "w-px" },
  { key: "licenseNo", label: "衛署字號", w: "w-px", max: 6 },
  { key: "manufacturer", label: "製造廠", w: "w-px", max: 6 },
];

export default function InventoryPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [editMode, setEditMode] = useState(false);
  const [imgModal, setImgModal] = useState<{ item: Item; edit: boolean } | null>(null);
  const [imgs, setImgs] = useState<string[]>([]);
  const [caps, setCaps] = useState<string[]>([]);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [detail, setDetail] = useState<Item | null>(null);

  function openImages(item: Item, edit: boolean) {
    setImgs(item.imageUrls || []);
    setCaps(item.imageCaptions || []);
    setImgModal({ item, edit });
  }
  async function saveImages() {
    if (!imgModal) return;
    const { item } = imgModal;
    setItems(list => list.map(it => it.id === item.id ? { ...it, imageUrls: imgs, imageCaptions: caps } : it));
    setImgModal(null);
    await fetch("/api/inventory", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, imageUrls: imgs, imageCaptions: caps }) });
  }

  const load = useCallback(async () => {
    const res = await fetch("/api/inventory");
    if (res.ok) setItems(await res.json());
  }, []);
  useEffect(() => { load(); }, [load]);

  // 是否可編輯（管理員或具「可編輯庫存表」權限）
  const [canEdit, setCanEdit] = useState(false);
  useEffect(() => {
    fetch("/api/me/access").then(r => r.ok ? r.json() : null).then(a => {
      if (a) setCanEdit(a.isAdmin || a.permissions.includes("inventory_edit"));
    });
  }, []);

  // 即時儲存單一欄位
  async function saveField(id: string, key: keyof Item, value: string) {
    setItems(list => list.map(it => it.id === id ? { ...it, [key]: value } : it));
    await fetch("/api/inventory", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, [key]: value }) });
  }

  async function addRow(category: string) {
    const res = await fetch("/api/inventory", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category }) });
    if (res.ok) { const created = await res.json(); setItems(list => [...list, created]); }
  }

  async function delRow(id: string) {
    if (!confirm("確定刪除此品項？")) return;
    setItems(list => list.filter(it => it.id !== id));
    await fetch("/api/inventory", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
  }

  // 快速查詢按鈕：全部 → 各分類 → 各保管 → 未分類（最後）
  const catList = [...new Set(items.map(i => i.category || "未分類"))];
  const realCats = catList.filter(c => c !== "未分類");
  const hasUncat = catList.includes("未分類");
  const custodians = [...new Set(items.map(i => i.custodian).filter(Boolean))] as string[];
  const filterButtons = [
    { v: "ALL", l: "全部" },
    ...realCats.map(c => ({ v: "cat:" + c, l: c })),
    ...custodians.map(c => ({ v: "cus:" + c, l: c })),
    ...(hasUncat ? [{ v: "cat:未分類", l: "未分類" }] : []),
  ];

  const q = search.trim().toLowerCase();
  const filtered = items.filter(i => {
    const matchQ = !q || [i.nameZh, i.nameEn, i.licenseNo, i.manufacturer, i.sponsor, i.remarks, i.shelf, i.quickMark].some(v => v?.toLowerCase().includes(q));
    const matchFilter = catFilter === "ALL"
      || (catFilter.startsWith("cat:") && (i.category || "未分類") === catFilter.slice(4))
      || (catFilter.startsWith("cus:") && (i.custodian || "") === catFilter.slice(4));
    return matchQ && matchFilter;
  });

  // 依分類分組（保留出現順序）
  const groups: { category: string; rows: Item[] }[] = [];
  for (const it of filtered) {
    const cat = it.category || "未分類";
    let g = groups.find(x => x.category === cat);
    if (!g) { g = { category: cat, rows: [] }; groups.push(g); }
    g.rows.push(it);
  }
  // 編輯模式下，選了單一分類但該組為空時也顯示空組（方便新增）
  if (editMode && catFilter.startsWith("cat:") && !groups.find(g => g.category === catFilter.slice(4))) {
    groups.push({ category: catFilter.slice(4), rows: [] });
  }

  // 流水號（依顯示順序連續編號）
  const serialMap = new Map<string, number>();
  let sc = 0;
  for (const g of groups) for (const it of g.rows) serialMap.set(it.id, ++sc);

  const trN = (s: string, n: number) => (s.length > n ? s.slice(0, n) + "…" : s);
  const sepCls = (c: { sep?: boolean; sepStrong?: boolean }) =>
    c.sepStrong ? "border-l border-dashed border-gray-500" : c.sep ? "border-l border-dashed border-gray-300" : "";

  const AddBar = ({ category }: { category: string }) => (
    <button
      type="button"
      onClick={() => addRow(category === "未分類" ? "" : category)}
      className="w-full flex items-center justify-center gap-1 py-1.5 text-xs text-gray-400 border border-dashed border-gray-300 rounded-lg hover:border-[#C0A163] hover:text-[#C0A163] transition-colors"
    >
      <Plus className="w-3.5 h-3.5" /> 新增一列
    </button>
  );

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Package className="w-6 h-6 text-brand" />
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">庫存表</h1>
        <span className="text-sm text-gray-400">{items.length} 品項</span>
      </div>

      <div className="relative max-w-sm mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input className="pl-9" placeholder="搜尋中文名 / 英文名 / 架位 / 快速記號 / 製造廠 / 贊助人 / 備註..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* 快速分類查詢 + 編輯模式 */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {filterButtons.map(b => (
          <button
            key={b.v}
            type="button"
            onClick={() => setCatFilter(b.v)}
            className="px-3 py-1.5 text-sm font-medium rounded-full border transition-colors"
            style={catFilter === b.v
              ? { borderColor: "#C0A163", backgroundColor: "#C0A163", color: "#fff" }
              : b.v.startsWith("cus:")
                ? { borderColor: "#C0A163", color: "#A8894E" }
                : { borderColor: "#e5e7eb", color: "#6b7280" }}
          >
            {b.l}
          </button>
        ))}
        {canEdit && (
          <button
            type="button"
            onClick={() => setEditMode(v => !v)}
            className="ml-auto px-3 py-1.5 text-sm font-medium rounded-lg border transition-colors"
            style={editMode
              ? { borderColor: "#C0A163", backgroundColor: "#FAF5EC", color: "#A8894E" }
              : { borderColor: "#e5e7eb", color: "#6b7280" }}
          >
            {editMode ? <span className="inline-flex items-center gap-1"><PenLine className="w-4 h-4" /> 編輯模式</span> : "編輯模式"}
          </button>
        )}
      </div>

      <div className="space-y-8">
        {groups.map(g => (
          <div key={g.category}>
            <h2 className="text-sm font-semibold text-gray-500 mb-2">{g.category}（{g.rows.length}）</h2>
            {editMode && <div className="mb-2"><AddBar category={g.category} /></div>}
            <DragScroll>
              <table className="w-full text-xs whitespace-nowrap">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="py-2 px-2 font-medium text-gray-500 w-px">#</th>
                    {COLS.map(c => <th key={c.key} className={`text-left py-2 px-2 font-medium text-gray-500 ${sepCls(c)}`}>{c.label}</th>)}
                    {editMode && <th className="py-2 px-2" />}
                  </tr>
                </thead>
                <tbody>
                  {g.rows.map(it => (
                    <tr key={it.id} className="border-b border-gray-100">
                      <td className="align-top w-px">
                        <button type="button" onClick={() => setDetail(it)} title="查看詳情" className="px-2 py-1.5 font-semibold tabular-nums hover:underline" style={{ color: "#C0A163" }}>{serialMap.get(it.id)}</button>
                      </td>
                      {COLS.map(c => (
                        <td key={c.key} className={`align-top ${c.w} ${sepCls(c)}`}>
                          <div className={c.key === "nameZh" ? "flex items-center gap-1" : ""}>
                            {editMode ? (
                              <input
                                defaultValue={(it[c.key] as string) ?? ""}
                                onBlur={e => { const v = e.target.value; if (v !== ((it[c.key] as string) ?? "")) saveField(it.id, c.key, v); }}
                                className={`w-full bg-transparent px-2 py-1.5 ${c.key === "nameZh" ? "font-medium text-gray-900" : "text-gray-600"} focus:outline-none focus:bg-amber-50 rounded`}
                              />
                            ) : (
                              <div
                                onClick={(c.key === "nameEn" || c.key === "shelf") ? () => setDetail(it) : undefined}
                                className={`px-2 py-1.5 ${c.key === "nameZh" ? "font-medium text-gray-900" : "text-gray-600"} ${(c.key === "nameEn" || c.key === "shelf") ? "cursor-pointer hover:underline" : ""}`}
                              >{(it[c.key] as string) ? trN(it[c.key] as string, c.max ?? 20) : "—"}</div>
                            )}
                            {c.key === "nameZh" && it.imageUrls?.length > 0 && (
                              <button type="button" onClick={() => openImages(it, false)} title="查看圖庫" className="flex-shrink-0 text-gray-400 hover:text-[#C0A163]"><ImageIcon className="w-3.5 h-3.5" /></button>
                            )}
                          </div>
                        </td>
                      ))}
                      {editMode && (
                        <td className="px-2">
                          <div className="flex gap-1">
                            <button onClick={() => openImages(it, true)} title="上傳圖片" className="p-1 text-gray-300 hover:text-[#C0A163]"><ImagePlus className="w-3.5 h-3.5" /></button>
                            <button onClick={() => delRow(it.id)} className="p-1 text-gray-300 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </DragScroll>
            {editMode && <div className="mt-2"><AddBar category={g.category} /></div>}
          </div>
        ))}
      </div>

      {/* 圖片上傳 / 圖庫檢視 */}
      {imgModal && (
        <Modal open onClose={() => setImgModal(null)} title={`${imgModal.item.nameZh || "品項"}　圖片`} className="max-w-2xl">
          {imgModal.edit ? (
            <div className="space-y-4">
              <MultiImageUploader images={imgs} captions={caps} onChange={(i, c) => { setImgs(i); setCaps(c); }} />
              <div className="flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => setImgModal(null)}>取消</Button>
                <Button type="button" onClick={saveImages}>儲存</Button>
              </div>
            </div>
          ) : imgs.length === 0 ? (
            <p className="text-center text-gray-400 py-8 text-sm">尚無圖片</p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {imgs.map((url, i) => (
                <div key={url} className="w-28">
                  <img src={url} alt={caps[i] || `圖片 ${i + 1}`} className="w-28 h-28 object-cover rounded-lg border border-gray-200 cursor-zoom-in hover:opacity-80" onClick={() => setLightbox(url)} />
                  {caps[i] && <p className="text-[10px] text-gray-400 mt-0.5 truncate text-center">{caps[i]}</p>}
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}

      {/* 詳情（流水號點擊）：四個項目一列 */}
      {detail && (
        <Modal open onClose={() => setDetail(null)} title={`${detail.nameZh || "品項"}　詳情`} className="max-w-3xl">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 text-sm">
            {COLS.map(c => (
              <div key={c.key}>
                <p className="text-xs text-gray-400 mb-0.5">{c.label}</p>
                <p className="text-gray-800 whitespace-pre-wrap break-words">{(detail[c.key] as string) || "—"}</p>
              </div>
            ))}
          </div>
          {detail.imageUrls?.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-2">圖片</p>
              <div className="flex flex-wrap gap-2">
                {detail.imageUrls.map((url, i) => (
                  <img key={url} src={url} alt={detail.imageCaptions?.[i] || `圖片 ${i + 1}`} className="w-20 h-20 object-cover rounded-lg border border-gray-200 cursor-zoom-in hover:opacity-80" onClick={() => setLightbox(url)} />
                ))}
              </div>
            </div>
          )}
        </Modal>
      )}

      {lightbox && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-6 cursor-zoom-out" onClick={() => setLightbox(null)}>
          <button className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center" onClick={() => setLightbox(null)}><X className="w-5 h-5" /></button>
          <img src={lightbox} alt="放大圖片" className="max-w-full max-h-[85vh] rounded-xl object-contain" />
        </div>
      )}
    </div>
  );
}

// 按住滑鼠左右拖曳捲動表格（點在輸入框/按鈕上時不啟動，以免干擾編輯）
function DragScroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const state = useRef({ down: false, startX: 0, scroll: 0 });
  return (
    <div
      ref={ref}
      onPointerDown={e => {
        if ((e.target as HTMLElement).closest("input,textarea,button")) return;
        state.current = { down: true, startX: e.clientX, scroll: ref.current!.scrollLeft };
        ref.current!.style.cursor = "grabbing";
      }}
      onPointerMove={e => {
        if (!state.current.down) return;
        ref.current!.scrollLeft = state.current.scroll - (e.clientX - state.current.startX);
      }}
      onPointerUp={() => { state.current.down = false; if (ref.current) ref.current.style.cursor = "grab"; }}
      onPointerLeave={() => { state.current.down = false; if (ref.current) ref.current.style.cursor = "grab"; }}
      className="overflow-x-auto border border-gray-200 rounded-xl bg-white"
      style={{ cursor: "grab" }}
    >
      {children}
    </div>
  );
}
