import nodemailer from "nodemailer";
import { env } from "./env";

export type OutboundEmail = {
  to: string;
  from?: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
};

const consoleOutbox: OutboundEmail[] = [];

export function getConsoleOutbox(): OutboundEmail[] {
  return consoleOutbox;
}

export async function sendEmail(message: OutboundEmail): Promise<{ id: string }> {
  const from = message.from || env.emailFrom;
  if (env.emailMode === "resend" && env.resendApiKey) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.resendApiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
        attachments: message.attachments?.map((attachment) => ({
          filename: attachment.filename,
          content: attachment.content.toString("base64"),
        })),
      }),
    });
    if (!response.ok) {
      throw new Error(`Resend failed: ${response.status}`);
    }
    const data = (await response.json()) as { id?: string };
    return { id: data.id || "resend" };
  }

  if (env.emailMode === "smtp" && env.smtpUrl) {
    const transport = nodemailer.createTransport(env.smtpUrl);
    const info = await transport.sendMail({
      from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
      attachments: message.attachments,
    });
    return { id: String(info.messageId) };
  }

  consoleOutbox.push({ ...message, from });
  console.log(`[email:console] to=${message.to} subject=${message.subject}`);
  if (message.text.includes("http")) {
    console.log(message.text);
  }
  return { id: `console-${Date.now()}` };
}
