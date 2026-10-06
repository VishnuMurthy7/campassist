import nodemailer from "nodemailer";
import { ENV } from "./_core/env";

type ResetEmail = { to: string; collegeName: string; resetUrl: string; accountType: "administrator" | "student" };
type RequestStatusEmail = { to: string; collegeName: string; requesterName: string; trackingId: string; subject: string; requestType: "complaint" | "enquiry"; status: string; };

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]!);
}

function resetEmailHtml(collegeName: string, resetUrl: string, accountType: ResetEmail["accountType"]) {
  const accountLabel = accountType === "student" ? "student" : "administrator";
  return `<main style="font-family:Arial,sans-serif;line-height:1.55;color:#102a43;max-width:600px;margin:auto;padding:24px"><h1 style="font-size:24px">Reset your ${accountLabel} password</h1><p>We received a request to reset the ${accountLabel} password for <strong>${escapeHtml(collegeName)}</strong>.</p><p><a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#102a43;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none">Reset password</a></p><p>This link expires in 30 minutes. If you did not request this reset, you can safely ignore this email.</p></main>`;
}

function requestStatusEmailHtml(input: RequestStatusEmail) {
  return `<main style="font-family:Arial,sans-serif;line-height:1.55;color:#102a43;max-width:600px;margin:auto;padding:24px"><p style="font-size:12px;font-weight:bold;letter-spacing:.12em;text-transform:uppercase;color:#b8891d">CampAssist · ${escapeHtml(input.collegeName)}</p><h1 style="font-size:24px">Your ${escapeHtml(input.requestType)} status has changed</h1><p>Hello ${escapeHtml(input.requesterName)},</p><p>The request <strong>${escapeHtml(input.subject)}</strong> is now <strong>${escapeHtml(input.status)}</strong>.</p><p>Your tracking ID is <strong>${escapeHtml(input.trackingId)}</strong>.</p><p>You can use this tracking ID in CampAssist to view the latest request status.</p></main>`;
}

async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  const gmailUser = process.env.GMAIL_SMTP_USER;
  const gmailAppPassword = process.env.GMAIL_SMTP_APP_PASSWORD;
  if (gmailUser && gmailAppPassword) {
    const transport = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: gmailUser, pass: gmailAppPassword } });
    await transport.sendMail({ from: `CampAssist <${gmailUser}>`, to, subject, html });
    return { delivered: true as const, provider: "gmail" as const };
  }
  if (!ENV.resendApiKey || !ENV.resendFromEmail) {
    console.warn("[Email] Email requested but neither Gmail SMTP nor Resend is configured.");
    return { delivered: false, reason: "not_configured" as const };
  }
  const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${ENV.resendApiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: ENV.resendFromEmail, to: [to], subject, html }) });
  if (!response.ok) throw new Error("Email delivery failed.");
  return { delivered: true as const, provider: "resend" as const };
}

async function sendPasswordResetEmail({ to, collegeName, resetUrl, accountType }: ResetEmail) {
  const subject = `Reset your ${collegeName} CampAssist password`;
  return sendEmail({ to, subject, html: resetEmailHtml(collegeName, resetUrl, accountType) });
}

export function sendAdminPasswordResetEmail({ to, collegeName, resetUrl }: Omit<ResetEmail, "accountType">) {
  return sendPasswordResetEmail({ to, collegeName, resetUrl, accountType: "administrator" });
}

export function sendStudentPasswordResetEmail({ to, collegeName, resetUrl }: Omit<ResetEmail, "accountType">) {
  return sendPasswordResetEmail({ to, collegeName, resetUrl, accountType: "student" });
}

export function sendRequestStatusEmail(input: RequestStatusEmail) {
  return sendEmail({ to: input.to, subject: `${input.collegeName} request ${input.status}: ${input.trackingId}`, html: requestStatusEmailHtml(input) });
}
