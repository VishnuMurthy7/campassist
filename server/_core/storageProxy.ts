import type { Express } from "express";
import { Readable } from "node:stream";
import { ENV } from "./env";

const APK_STORAGE_KEY = "app-debug_9405a0a9.apk";
const APK_DOWNLOAD_NAME = "CampAssist.apk";

async function getSignedStorageUrl(key: string) {
  if (!ENV.forgeApiUrl || !ENV.forgeApiKey) return null;

  const forgeUrl = new URL(
    "v1/storage/presign/get",
    ENV.forgeApiUrl.replace(/\/+$/, "") + "/",
  );
  forgeUrl.searchParams.set("path", key);

  const forgeResp = await fetch(forgeUrl, {
    headers: { Authorization: `Bearer ${ENV.forgeApiKey}` },
  });

  if (!forgeResp.ok) {
    const body = await forgeResp.text().catch(() => "");
    console.error(`[StorageProxy] forge error: ${forgeResp.status} ${body}`);
    return null;
  }

  const { url } = (await forgeResp.json()) as { url: string };
  return url || null;
}

export function registerStorageProxy(app: Express) {
  app.get("/api/download/CampAssist.apk", async (_req, res) => {
    if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
      res.status(500).send("Storage proxy not configured");
      return;
    }

    try {
      const signedUrl = await getSignedStorageUrl(APK_STORAGE_KEY);
      if (!signedUrl) {
        res.status(502).send("Empty signed URL from backend");
        return;
      }

      const upstream = await fetch(signedUrl);
      if (!upstream.ok || !upstream.body) {
        console.error(`[StorageProxy] APK fetch error: ${upstream.status}`);
        res.status(502).send("APK storage backend error");
        return;
      }

      res.status(200);
      res.set({
        "Content-Type": "application/vnd.android.package-archive",
        "Content-Disposition": `attachment; filename="${APK_DOWNLOAD_NAME}"`,
        "Cache-Control": "no-store",
      });
      Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]).pipe(res);
    } catch (err) {
      console.error("[StorageProxy] APK download failed:", err);
      res.status(502).send("APK download error");
    }
  });

  app.get("/manus-storage/*", async (req, res) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key) {
      res.status(400).send("Missing storage key");
      return;
    }

    if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
      res.status(500).send("Storage proxy not configured");
      return;
    }

    try {
      const signedUrl = await getSignedStorageUrl(key);
      if (!signedUrl) {
        res.status(502).send("Empty signed URL from backend");
        return;
      }

      res.set("Cache-Control", "no-store");
      res.redirect(307, signedUrl);
    } catch (err) {
      console.error("[StorageProxy] failed:", err);
      res.status(502).send("Storage proxy error");
    }
  });
}

export { APK_DOWNLOAD_NAME, APK_STORAGE_KEY };
