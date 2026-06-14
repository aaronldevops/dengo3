import nodemailer from "nodemailer";

const APP_URL = process.env.APP_URL || "http://localhost:3000";

function getTransport() {
  if (!process.env.SMTP_HOST) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
}

export async function sendMail(to: string, subject: string, html: string) {
  const transport = getTransport();
  if (!transport) {
    // SMTP 未設定時印出信件內容，方便開發測試
    console.log(`\n=== [DEV] Email to: ${to} ===\n主旨: ${subject}\n${html.replace(/<[^>]+>/g, "")}\n===\n`);
    return;
  }
  await transport.sendMail({
    from: process.env.MAIL_FROM || `"Dengo 志工服務" <no-reply@dengo.local>`,
    to,
    subject,
    html,
  });
}

export function welcomeEmail(name: string, email: string) {
  const loginUrl = `${APP_URL}/login`;
  return {
    subject: "感謝您的大愛參與 — Dengo 志工服務入口網",
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; color: #333;">
        <h2 style="color: #C0A163;">親愛的 ${name}，感謝您的大愛參與！</h2>
        <p>我們已收到您的志工報名，請使用您的帳號密碼登入志工服務入口網，查看活動資訊並完善個人資料。</p>
        <table style="background: #FAF5EC; border-radius: 8px; padding: 16px; width: 100%; margin: 16px 0;">
          <tr><td style="padding: 6px 16px; color: #888;">登入帳號</td><td style="padding: 6px 16px; font-weight: bold;">${email}</td></tr>
          <tr><td style="padding: 6px 16px; color: #888;">登入密碼</td><td style="padding: 6px 16px;">您註冊時設定的密碼</td></tr>
          <tr><td style="padding: 6px 16px; color: #888;">登入網址</td><td style="padding: 6px 16px;"><a href="${loginUrl}" style="color: #C0A163;">${loginUrl}</a></td></tr>
        </table>
        <p>若忘記密碼，可在登入頁點選「忘記密碼」重新設定。</p>
        <p style="color: #888; font-size: 13px;">報名資料審核通過後，您將可以查看分組名單與完整日程。</p>
        <p style="margin-top: 24px;">Dengo 志工服務團隊 敬上</p>
      </div>
    `,
  };
}

export function resetPasswordEmail(name: string, token: string) {
  const resetUrl = `${APP_URL}/reset-password?token=${token}`;
  return {
    subject: "重設密碼 — Dengo 志工服務入口網",
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; color: #333;">
        <h2 style="color: #C0A163;">${name} 您好</h2>
        <p>我們收到了您的密碼重設請求，請點擊以下連結設定新密碼（1 小時內有效）：</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background: #C0A163; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;">重設密碼</a>
        </p>
        <p style="color: #888; font-size: 13px;">若您沒有提出此請求，請忽略此信件，您的密碼不會改變。</p>
      </div>
    `,
  };
}
