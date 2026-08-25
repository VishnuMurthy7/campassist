import nodemailer from "nodemailer";
import { ENV } from "./_core/env";

type ResetEmail = { to: string; collegeName: string; resetUrl: string };

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]!);
}

function resetEmailHtml(collegeName: string, resetUrl: string) {
  return `<main style="font-family:Arial,sans-serif;line-height:1.55;color:#102a43;max-width:600px;margin:auto;padding:24px"><h1 style="font-size:24px">Reset your administrator password</h1><p>We received a request to reset the administrator password for <strong>${escapeHtml(collegeName)}</strong>.</p><p><a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#102a43;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none">Reset password</a></p><p>This link expires in 30 minutes. If you did not request a password reset, you can safely ignore this email.</p></main>`;
}

/** Sends a reset link when production email credentials are configured. Never returns email-provider details to callers. */
export async function sendAdminPasswordResetEmail({ to, collegeName, resetUrl }: ResetEmail) {
  const gmailUser = process.env.GMAIL_SMTP_USER;
  const gmailAppPassword = process.env.GMAIL_SMTP_APP_PASSWORD;
  const subject = `Reset your ${collegeName} CampAssist password`;
  const html = resetEmailHtml(collegeName, resetUrl);

  if (gmailUser && gmailAppPassword) {
    const transport = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: gmailUser, pass: gmailAppPassword } });
    await transport.sendMail({ from: `CampAssist <${gmailUser}>`, to, subject, html });
    return { delivered: true as const, provider: "gmail" as const };
  }

  if (!ENV.resendApiKey || !ENV.resendFromEmail) {
    console.warn("[Email] Password reset requested but neither Gmail SMTP nor Resend is configured.");
    return { delivered: false, reason: "not_configured" as const };
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${ENV.resendApiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: ENV.resendFromEmail,
      to: [to],
      subject,
      html,
    }),
  });
  if (!response.ok) throw new Error("Password reset email delivery failed.");
  return { delivered: true as const, provider: "resend" as const };
}
