import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const heicConvert = require("heic-convert");

const MAX_SIZE = 10 * 1024 * 1024; // 10MB（HEIC 原檔較大，轉檔後會變小）

function isHeic(file: File) {
  const ext = path.extname(file.name).toLowerCase();
  return ext === ".heic" || ext === ".heif" || file.type === "image/heic" || file.type === "image/heif";
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !["ADMIN", "COORDINATOR"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const formData = await req.formData();
  const files = formData.getAll("files") as File[];
  if (!files.length) return NextResponse.json({ error: "沒有檔案" }, { status: 400 });

  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });

  const urls: string[] = [];
  for (const file of files) {
    if (!file.type.startsWith("image/") && !isHeic(file)) continue;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: `${file.name} 超過 10MB 限制` }, { status: 400 });
    }
    let bytes = Buffer.from(await file.arrayBuffer());
    let ext = path.extname(file.name) || ".png";
    if (isHeic(file)) {
      // 瀏覽器無法顯示 HEIC，上傳時即轉為 JPEG
      bytes = Buffer.from(await heicConvert({ buffer: bytes, format: "JPEG", quality: 0.85 }));
      ext = ".jpg";
    }
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    await writeFile(path.join(dir, name), bytes);
    urls.push(`/uploads/${name}`);
  }
  return NextResponse.json({ urls });
}
