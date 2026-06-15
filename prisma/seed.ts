import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminHash = await bcrypt.hash("admin1234", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@dengo3.com" },
    update: {},
    create: { name: "系統管理員", email: "admin@dengo3.com", passwordHash: adminHash, role: "ADMIN", status: "APPROVED" },
  });

  const coordHash = await bcrypt.hash("coord1234", 12);
  await prisma.user.upsert({
    where: { email: "coord@dengo3.com" },
    update: {},
    create: { name: "活動協調員", email: "coord@dengo3.com", passwordHash: coordHash, role: "COORDINATOR", status: "APPROVED" },
  });

  const v1Hash = await bcrypt.hash("volunteer123", 12);
  const vol1 = await prisma.user.upsert({
    where: { email: "volunteer1@example.com" },
    update: {},
    create: { name: "王小明", email: "volunteer1@example.com", passwordHash: v1Hash, role: "VOLUNTEER", status: "APPROVED", phone: "+886912345678" },
  });

  await prisma.passportInfo.upsert({
    where: { userId: vol1.id },
    update: {},
    create: { userId: vol1.id, number: "A12345678", nationality: "台灣", expiryDate: new Date("2028-12-31") },
  });

  await prisma.announcement.upsert({
    where: { id: "seed-ann-1" },
    update: {},
    create: {
      id: "seed-ann-1",
      title: "歡迎加入志工團隊！",
      content: "感謝您報名參加本次活動。請盡快完成個人資料（護照與航班資訊），以便我們為您安排住宿與接送。",
      authorId: admin.id,
      isPublic: true,
    },
  });

  await prisma.event.upsert({
    where: { id: "seed-evt-1" },
    update: {},
    create: {
      id: "seed-evt-1",
      title: "志工報到暨說明會",
      description: "請攜帶護照與身份證件辦理報到手續",
      startAt: new Date("2026-07-01T09:00:00"),
      endAt: new Date("2026-07-01T12:00:00"),
      location: "主場館一樓大廳",
      type: "Meeting",
      isPublic: true,
    },
  });

  await prisma.event.upsert({
    where: { id: "seed-evt-2" },
    update: {},
    create: {
      id: "seed-evt-2",
      title: "志工培訓課程",
      startAt: new Date("2026-07-02T08:00:00"),
      endAt: new Date("2026-07-02T17:00:00"),
      location: "會議廳 B",
      type: "Training",
      isPublic: true,
    },
  });

  // Room model 僅有 id 為唯一鍵；roomNumber 非 unique 且 schema 無 building/floor 欄位，
  // 原本以 roomNumber 當 upsert where 並寫入 building/floor 會編譯/執行失敗。
  // 改以 findFirst 守衛保持冪等，欄位對齊現行 schema。
  const seedRooms = [
    { roomNumber: "A101", capacity: 2, type: "Standard" },
    { roomNumber: "A102", capacity: 4, type: "Dormitory" },
    { roomNumber: "B201", capacity: 2, type: "Standard" },
  ];
  for (const room of seedRooms) {
    const existing = await prisma.room.findFirst({ where: { roomNumber: room.roomNumber } });
    if (!existing) await prisma.room.create({ data: room });
  }

  console.log("✓ Seed completed");
  console.log("  Admin:       admin@dengo3.com / admin1234");
  console.log("  Coordinator: coord@dengo3.com / coord1234");
  console.log("  Volunteer:   volunteer1@example.com / volunteer123");
}

main().catch(console.error).finally(() => prisma.$disconnect());
