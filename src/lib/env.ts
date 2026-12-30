function required(name: string, fallback?: string): string {
  const value = process.env[name]?.trim() || fallback;
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

export const published = Boolean(process.env.CURSOR_APP_ID?.trim());

export const env = {
  appUrl: process.env.APP_URL?.trim() || "http://localhost:3000",
  authSecret: process.env.AUTH_SECRET?.trim() || (published ? "" : "dev-auth-secret-change-me"),
  cronSecret: process.env.CRON_SECRET?.trim() || (published ? "" : "dev-cron-secret"),
  demoMode: process.env.DEMO_MODE === "true" && !published && process.env.NODE_ENV !== "production",
  databaseUrl:
    process.env.DATABASE_URL?.trim() ||
    "postgres://kindleletter:kindleletter@localhost:5432/kindleletter",
  emailMode: (process.env.EMAIL_MODE?.trim() || "console") as "console" | "resend" | "smtp",
  emailFrom: process.env.EMAIL_FROM?.trim() || "Kindle Letter <hello@send.kindleletter.com>",
  resendApiKey: process.env.RESEND_API_KEY?.trim() || "",
  smtpUrl: process.env.SMTP_URL?.trim() || "",
  openaiApiKey: process.env.OPENAI_API_KEY?.trim() || "",
  openaiBaseUrl: process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1",
  openaiModel: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
  openaiEmbeddingModel: process.env.OPENAI_EMBEDDING_MODEL?.trim() || "text-embedding-3-small",
  featureBilling: process.env.FEATURE_BILLING === "true",
  sendDomain: process.env.SEND_DOMAIN?.trim() || "send.kindleletter.com",
  inboundDomain: process.env.INBOUND_DOMAIN?.trim() || "in.kindleletter.com",
  s3Bucket: process.env.S3_BUCKET?.trim() || "",
  googleDriveClientId: process.env.GOOGLE_DRIVE_CLIENT_ID?.trim() || "",
  googleDriveClientSecret: process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim() || "",
  dropboxClientId: process.env.DROPBOX_CLIENT_ID?.trim() || "",
  dropboxClientSecret: process.env.DROPBOX_CLIENT_SECRET?.trim() || "",
};

export function requireDatabaseUrl(): string {
  return required("DATABASE_URL", env.databaseUrl);
}
