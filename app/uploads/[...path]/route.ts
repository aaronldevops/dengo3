import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

// 在 production(next start)下,public/ 只服務 build 當時就存在的檔案,
// runtime 才寫入 public/uploads 的圖片不會被靜態服務(會 404)。
// 這支路由直接從磁碟讀取並回傳,讓上傳的圖在 production 也能讀到。
const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;
  const baseDir = path.join(process.cwd(), "public", "uploads");
  const filePath = path.join(baseDir, ...segments);

  // 防目錄穿越:解析後必須仍在 uploads 目錄內
  if (!filePath.startsWith(baseDir + path.sep)) {
    return NextResponse.json({ error: "Bad path" }, { status: 400 });
  }

  try {
    const data = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": CONTENT_TYPES[ext] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
