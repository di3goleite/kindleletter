import { env } from "./env";
import { KOBO_DRIVE_FOLDER, KOBO_DROPBOX_FOLDER } from "./kobo";

export type CloudProviderId = "google_drive" | "dropbox";

export type CloudDropInput = {
  provider: CloudProviderId;
  filename: string;
  bytes: Buffer;
  accessToken?: string | null;
  mock?: boolean;
};

export type CloudDropResult = {
  ok: boolean;
  mocked: boolean;
  path: string;
  providerId: string;
};

export function googleDriveConfigured(): boolean {
  return Boolean(env.googleDriveClientId && env.googleDriveClientSecret);
}

export function dropboxConfigured(): boolean {
  return Boolean(env.dropboxClientId && env.dropboxClientSecret);
}

export function cloudMockMode(provider: CloudProviderId): boolean {
  return provider === "google_drive" ? !googleDriveConfigured() : !dropboxConfigured();
}

export function cloudFolder(provider: CloudProviderId): string {
  return provider === "google_drive" ? KOBO_DRIVE_FOLDER : KOBO_DROPBOX_FOLDER;
}

async function dropGoogleDrive(input: CloudDropInput): Promise<CloudDropResult> {
  const folder = KOBO_DRIVE_FOLDER;
  const path = `${folder}/${input.filename}`;
  if (input.mock || cloudMockMode("google_drive") || !input.accessToken) {
    return { ok: true, mocked: true, path, providerId: `mock-drive-${Date.now()}` };
  }

  const search = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(`name='${folder}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)}&fields=files(id,name)`,
    { headers: { authorization: `Bearer ${input.accessToken}` } },
  );
  if (!search.ok) throw new Error(`Google Drive folder lookup failed: ${search.status}`);
  const found = (await search.json()) as { files?: { id: string }[] };
  let folderId = found.files?.[0]?.id;
  if (!folderId) {
    const created = await fetch("https://www.googleapis.com/drive/v3/files", {
      method: "POST",
      headers: {
        authorization: `Bearer ${input.accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ name: folder, mimeType: "application/vnd.google-apps.folder" }),
    });
    if (!created.ok) throw new Error(`Google Drive folder create failed: ${created.status}`);
    folderId = ((await created.json()) as { id: string }).id;
  }

  const metadata = { name: input.filename, parents: [folderId] };
  const boundary = `kl${Date.now()}`;
  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\ncontent-type: application/epub+zip\r\n\r\n`,
    ),
    input.bytes,
    Buffer.from(`\r\n--${boundary}--`),
  ]);
  const upload = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
    method: "POST",
    headers: {
      authorization: `Bearer ${input.accessToken}`,
      "content-type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (!upload.ok) throw new Error(`Google Drive upload failed: ${upload.status}`);
  const data = (await upload.json()) as { id?: string };
  return { ok: true, mocked: false, path, providerId: data.id || "drive" };
}

async function dropDropbox(input: CloudDropInput): Promise<CloudDropResult> {
  const path = `${KOBO_DROPBOX_FOLDER}/${input.filename}`;
  if (input.mock || cloudMockMode("dropbox") || !input.accessToken) {
    return { ok: true, mocked: true, path, providerId: `mock-dropbox-${Date.now()}` };
  }
  const upload = await fetch("https://content.dropboxapi.com/2/files/upload", {
    method: "POST",
    headers: {
      authorization: `Bearer ${input.accessToken}`,
      "content-type": "application/octet-stream",
      "Dropbox-API-Arg": JSON.stringify({ path, mode: "overwrite", mute: true }),
    },
    body: new Uint8Array(input.bytes),
  });
  if (!upload.ok) throw new Error(`Dropbox upload failed: ${upload.status}`);
  const data = (await upload.json()) as { id?: string };
  return { ok: true, mocked: false, path, providerId: data.id || "dropbox" };
}

export async function dropCloudFile(input: CloudDropInput): Promise<CloudDropResult> {
  if (input.provider === "google_drive") return dropGoogleDrive(input);
  return dropDropbox(input);
}

export function googleDriveAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.googleDriveClientId,
    redirect_uri: `${env.appUrl}/api/oauth/google-drive/callback`,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: "https://www.googleapis.com/auth/drive.file",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export function dropboxAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.dropboxClientId,
    redirect_uri: `${env.appUrl}/api/oauth/dropbox/callback`,
    response_type: "code",
    token_access_type: "offline",
    state,
  });
  return `https://www.dropbox.com/oauth2/authorize?${params.toString()}`;
}
