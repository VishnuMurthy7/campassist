import tls from "node:tls";
import { describe, expect, it } from "vitest";

function authenticateGmailSmtp(user: string, appPassword: string) {
  return new Promise<void>((resolve, reject) => {
    const socket = tls.connect({ host: "smtp.gmail.com", port: 465, servername: "smtp.gmail.com" });
    let step = 0;
    let complete = false;
    const fail = (error: Error) => { if (!complete) { complete = true; socket.destroy(); reject(error); } };
    const succeed = () => { if (!complete) { complete = true; socket.end("QUIT\r\n"); resolve(); } };
    const respond = (command: string) => socket.write(`${command}\r\n`);

    socket.setTimeout(15_000, () => fail(new Error("Timed out while authenticating Gmail SMTP.")));
    socket.once("error", error => fail(error));
    socket.on("data", data => {
      const response = data.toString("utf8");
      if (response.startsWith("5")) return fail(new Error(`Gmail SMTP authentication failed: ${response.trim()}`));
      if (step === 0 && response.startsWith("220")) { step = 1; return respond("EHLO campassist.local"); }
      if (step === 1 && response.includes("250 ")) { step = 2; return respond("AUTH LOGIN"); }
      if (step === 2 && response.startsWith("334")) { step = 3; return respond(Buffer.from(user).toString("base64")); }
      if (step === 3 && response.startsWith("334")) { step = 4; return respond(Buffer.from(appPassword).toString("base64")); }
      if (step === 4 && response.startsWith("235")) return succeed();
    });
  });
}

describe("Gmail SMTP password-reset credentials", () => {
  it("authenticates the configured Gmail app password without sending an email", async () => {
    const user = process.env.GMAIL_SMTP_USER;
    const appPassword = process.env.GMAIL_SMTP_APP_PASSWORD;
    expect(user).toBeTruthy();
    expect(appPassword).toBeTruthy();
    await expect(authenticateGmailSmtp(user!, appPassword!)).resolves.toBeUndefined();
  }, 20_000);
});
