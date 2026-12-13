import fs from "node:fs/promises";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { decryptVaultText, encryptVaultText } from "@/lib/crypto-vault";

interface StoredOAuthTokens {
  access_token: string;
  refresh_token?: string;
  expiry_date?: number;
}

export function isGoogleDriveEnvConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function getGoogleRedirectUri(origin: string): string {
  return (
    process.env.GOOGLE_REDIRECT_URI || `${origin}/api/app/backups/gdrive/callback`
  );
}

export function signOAuthState(userId: string): string {
  const secret =
    process.env.SESSION_SECRET ||
    "fenan-dental-clinic-local-dev-only-secret-key-32ch";
  const payload = Buffer.from(
    JSON.stringify({ userId, ts: Date.now() })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyOAuthState(state: string): { userId: string } | null {
  const parts = state.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const secret =
    process.env.SESSION_SECRET ||
    "fenan-dental-clinic-local-dev-only-secret-key-32ch";
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      userId: string;
      ts: number;
    };
    if (Date.now() - parsed.ts > 15 * 60 * 1000) return null;
    return { userId: parsed.userId };
  } catch {
    return null;
  }
}

export function buildGoogleAuthUrl(origin: string, userId: string): string {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error("GOOGLE_OAUTH_NOT_CONFIGURED");
  const redirectUri = getGoogleRedirectUri(origin);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/drive.file",
      "https://www.googleapis.com/auth/userinfo.email",
    ].join(" "),
    state: signOAuthState(userId),
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleAuthCode(code: string, origin: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("GOOGLE_OAUTH_NOT_CONFIGURED");

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: getGoogleRedirectUri(origin),
      grant_type: "authorization_code",
    }),
  });
  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || "Failed to exchange Google OAuth code");
  }

  let accountEmail: string | null = null;
  try {
    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (userRes.ok) {
      const u = await userRes.json();
      accountEmail = u.email || null;
    }
  } catch {
    // optional email
  }

  const tokens: StoredOAuthTokens = {
    access_token: tokenData.access_token,
    refresh_token: tokenData.refresh_token,
    expiry_date: Date.now() + (Number(tokenData.expires_in) || 3600) * 1000,
  };

  await prisma.googleDriveConfig.upsert({
    where: { id: "default" },
    update: {
      isConnected: true,
      accountEmail,
      encryptedTokens: encryptVaultText(JSON.stringify(tokens)),
      connectedAt: new Date(),
    },
    create: {
      id: "default",
      isConnected: true,
      accountEmail,
      encryptedTokens: encryptVaultText(JSON.stringify(tokens)),
      connectedAt: new Date(),
    },
  });

  return { accountEmail };
}

async function getValidGoogleAccessToken(): Promise<{
  accessToken: string;
  folderId: string | null;
}> {
  const cfg = await prisma.googleDriveConfig.findUnique({ where: { id: "default" } });
  if (!cfg || !cfg.isConnected || !cfg.encryptedTokens) {
    throw new Error("GOOGLE_DRIVE_NOT_CONNECTED");
  }
  const tokens = JSON.parse(decryptVaultText(cfg.encryptedTokens)) as StoredOAuthTokens;

  if (tokens.expiry_date && Date.now() < tokens.expiry_date - 60_000) {
    return { accessToken: tokens.access_token, folderId: cfg.folderId };
  }

  if (!tokens.refresh_token) {
    throw new Error("GOOGLE_DRIVE_REAUTH_REQUIRED");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("GOOGLE_OAUTH_NOT_CONFIGURED");
  }

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: tokens.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error("GOOGLE_DRIVE_TOKEN_REFRESH_FAILED");
  }

  const updatedTokens: StoredOAuthTokens = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || tokens.refresh_token,
    expiry_date: Date.now() + (Number(data.expires_in) || 3600) * 1000,
  };

  await prisma.googleDriveConfig.update({
    where: { id: "default" },
    data: { encryptedTokens: encryptVaultText(JSON.stringify(updatedTokens)) },
  });

  return { accessToken: updatedTokens.access_token, folderId: cfg.folderId };
}

export async function listGoogleDriveFolders() {
  const { accessToken } = await getValidGoogleAccessToken();
  const q = encodeURIComponent(
    "mimeType = 'application/vnd.google-apps.folder' and trashed = false"
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=50`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    throw new Error("Failed to list Google Drive folders");
  }
  const data = (await res.json()) as { files?: { id: string; name: string }[] };
  return data.files || [];
}

export async function createGoogleDriveFolder(name: string) {
  const { accessToken } = await getValidGoogleAccessToken();
  const res = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.id) {
    throw new Error("Failed to create Google Drive folder");
  }
  return { id: data.id as string, name: data.name as string };
}

export async function uploadBackupToGoogleDrive(backupId: string) {
  const backup = await prisma.systemBackup.findUnique({ where: { id: backupId } });
  if (!backup) throw new Error("Backup not found");

  await prisma.systemBackup.update({
    where: { id: backupId },
    data: { gdriveStatus: "UPLOADING", gdriveError: null },
  });

  try {
    const { accessToken, folderId } = await getValidGoogleAccessToken();
    const filePath = `${process.cwd()}/storage/backups/${backup.filename}`;
    const fileBytes = await fs.readFile(filePath);

    const metadata = {
      name: backup.filename,
      ...(folderId ? { parents: [folderId] } : {}),
    };

    const boundary = `fenan_drive_${crypto.randomBytes(8).toString("hex")}`;
    const metaPart = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(
        metadata
      )}\r\n--${boundary}\r\nContent-Type: application/zip\r\n\r\n`,
      "utf8"
    );
    const endPart = Buffer.from(`\r\n--${boundary}--`, "utf8");
    const bodyBuf = Buffer.concat([metaPart, fileBytes, endPart]);

    const uploadRes = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": `multipart/related; boundary=${boundary}`,
        },
        body: bodyBuf,
      }
    );

    const uploadJson = await uploadRes.json();
    if (!uploadRes.ok || !uploadJson.id) {
      throw new Error(uploadJson.error?.message || "Google Drive upload failed");
    }

    const updated = await prisma.systemBackup.update({
      where: { id: backupId },
      data: {
        gdriveStatus: "UPLOADED",
        gdriveFileId: uploadJson.id,
        gdriveUploadedAt: new Date(),
        gdriveError: null,
      },
    });

    return {
      ...updated,
      sizeBytes: Number(updated.sizeBytes),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed";
    await prisma.systemBackup.update({
      where: { id: backupId },
      data: { gdriveStatus: "FAILED", gdriveError: msg },
    });
    throw new Error(msg);
  }
}

