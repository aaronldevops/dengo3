import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendMail, resetPasswordEmail } from "@/lib/mail";
import crypto from "crypto";

export async function POST(req: Request) {
  const { email } = await req.json();
  if (!email) return NextResponse.json({ error: "請輸入電子郵件" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { email } });
  // 無論帳號是否存在都回成功，避免被用來探測帳號
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await prisma.passwordResetToken.create({
      data: { token, userId: user.id, expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
    });
    try {
      const mail = resetPasswordEmail(user.name, token);
      await sendMail(user.email, mail.subject, mail.html);
    } catch (e) {
      console.error("Reset email failed:", e);
    }
  }
  return NextResponse.json({ ok: true });
}
