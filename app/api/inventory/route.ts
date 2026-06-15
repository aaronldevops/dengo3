import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { canView, canEdit } from "@/lib/access";

async function requireView() {
  return (await canView("inventory")) ? true : null;
}
async function requireEdit() {
  return (await canEdit("inventory")) ? true : null;
}

const FIELDS = ["category", "nameZh", "nameEn", "licenseNo", "spec", "packUnit", "totalQty", "thaiQty", "fromTaiwanQty", "manufacturer", "doctor", "medicalOrder", "quickMark", "expiry", "remarks", "custodian", "shelf", "sponsor"] as const;

function pick(body: Record<string, unknown>) {
  const data: Record<string, string | null> = {};
  for (const f of FIELDS) {
    if (body[f] !== undefined) data[f] = (body[f] as string)?.toString().trim() || null;
  }
  return data;
}

export async function GET() {
  const session = await requireView();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const items = await prisma.inventoryItem.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const session = await requireEdit();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const data = pick(body);
  const max = await prisma.inventoryItem.aggregate({ _max: { sortOrder: true } });
  const item = await prisma.inventoryItem.create({
    data: { ...data, nameZh: data.nameZh ?? "", sortOrder: (max._max.sortOrder ?? 0) + 1 },
  });
  return NextResponse.json(item, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await requireEdit();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id, ...rest } = await req.json();
  const data: Record<string, unknown> = pick(rest);
  if (rest.imageUrls !== undefined) data.imageUrls = rest.imageUrls ?? [];
  if (rest.imageCaptions !== undefined) data.imageCaptions = rest.imageCaptions ?? [];
  const item = await prisma.inventoryItem.update({ where: { id }, data });
  return NextResponse.json(item);
}

export async function DELETE(req: Request) {
  const session = await requireEdit();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await req.json();
  await prisma.inventoryItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
