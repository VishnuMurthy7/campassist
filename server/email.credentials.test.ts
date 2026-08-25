import { describe, expect, it } from "vitest";
import { ENV } from "./_core/env";

describe("administrator reset-email credentials", () => {
  it("uses the configured Gmail account as the password-reset sender", () => {
    expect(process.env.GMAIL_SMTP_USER).toBe("campassist1931@gmail.com");
    expect(process.env.GMAIL_SMTP_APP_PASSWORD).toBeTruthy();
  });

  it("accepts the configured Resend API credential for a future verified-domain fallback", async () => {
    expect(ENV.resendApiKey).toBeTruthy();
    const response = await fetch("https://api.resend.com/domains", {
      headers: { Authorization: `Bearer ${ENV.resendApiKey}` },
    });
    expect(response.status).not.toBe(401);
    expect(response.status).not.toBe(403);
  }, 15_000);
});
