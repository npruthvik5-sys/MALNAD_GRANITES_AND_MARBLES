import express, { Router, type IRouter, type Request, type Response } from "express";
import { Readable } from "stream";
import {
  RequestUploadUrlBody as UploadUrlRequest,
  RequestUploadUrlResponse as UploadUrlResponse,
} from "@workspace/api-zod";
import { ObjectStorageService, ObjectNotFoundError } from "../lib/objectStorage";
import { ObjectPermission } from "../lib/objectAcl";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

/**
 * POST /storage/uploads/request-url
 *
 * Request a presigned URL for file upload.
 * The client sends JSON metadata (name, size, contentType) — NOT the file.
 * Then uploads the file directly to the returned presigned URL.
 */
router.post("/storage/uploads/request-url", async (req: Request, res: Response) => {
  if (!req.session?.isAdmin) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = UploadUrlRequest.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid required fields" });
    return;
  }

  try {
    const { name, size, contentType } = parsed.data;

    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
    const responseUploadURL = uploadURL.startsWith("/objects/")
      ? `/api/storage${objectPath}`
      : uploadURL;

    res.json(
      UploadUrlResponse.parse({
        uploadURL: responseUploadURL,
        objectPath,
      }),
    );
  } catch (error) {
    req.log.error({ err: error }, "Error generating upload URL");
    const message =
      error instanceof Error ? error.message : "Failed to generate upload URL";
    res.status(500).json({ error: message });
  }
});

/**
 * GET /storage/public-objects/*
 *
 * Serve public assets from PUBLIC_OBJECT_SEARCH_PATHS.
 * These are unconditionally public — no authentication or ACL checks.
 * IMPORTANT: Always provide this endpoint when object storage is set up.
 */
router.get(/^\/storage\/public-objects\/(.+)$/, async (req: Request, res: Response) => {
  try {
    const raw = req.params[0];
    const filePath = Array.isArray(raw) ? raw.join("/") : raw;
    const file = await objectStorageService.searchPublicObject(filePath);
    if (!file) {
      res.status(404).json({ error: "File not found" });
      return;
    }

    const response = await objectStorageService.downloadObject(file);

    res.status(response.status);
    response.headers.forEach((value, key) => res.setHeader(key, value));

    if (response.body) {
      const nodeStream = Readable.from(response.body);
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch (error) {
    req.log.error({ err: error }, "Error serving public object");
    res.status(500).json({ error: "Failed to serve public object" });
  }
});

router.put(
  "/storage/objects/uploads/:id",
  express.raw({ type: "*/*", limit: "20mb" }),
  async (req: Request, res: Response) => {
    if (!req.session?.isAdmin) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    try {
      const objectPath = `/objects/uploads/${req.params.id}`;
      const contentType = req.headers["content-type"] as string | undefined;
      const body = req.body as Buffer | Uint8Array;

      if (!body || body.length === 0) {
        res.status(400).json({ error: "Empty upload body" });
        return;
      }

      await objectStorageService.uploadObject(objectPath, body, contentType);
      res.status(200).end();
    } catch (error) {
      req.log.error({ err: error }, "Error uploading object");
      res.status(500).json({ error: "Failed to upload object" });
    }
  },
);

router.put(
  /^\/storage\/objects\/(.+)$/,
  express.raw({ type: "*/*", limit: "20mb" }),
  async (req: Request, res: Response) => {
    if (!req.session?.isAdmin) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    try {
      const raw = req.params[0];
      const wildcardPath = Array.isArray(raw) ? raw.join("/") : raw;
      const objectPath = `/objects/${wildcardPath}`;
      const contentType = req.headers["content-type"] as string | undefined;
      const body = req.body as Buffer | Uint8Array;

      if (!body || body.length === 0) {
        res.status(400).json({ error: "Empty upload body" });
        return;
      }

      await objectStorageService.uploadObject(objectPath, body, contentType);
      res.status(200).end();
    } catch (error) {
      req.log.error({ err: error }, "Error uploading object");
      res.status(500).json({ error: "Failed to upload object" });
    }
  },
);

/**
 * GET /storage/objects/*
 *
 * Serve object entities from PRIVATE_OBJECT_DIR.
 * These are served from a separate path from /public-objects and can optionally
 * be protected with authentication or ACL checks based on the use case.
 */
router.get(/^\/storage\/objects\/(.+)$/, async (req: Request, res: Response) => {
  try {
    const raw = req.params[0];
    const wildcardPath = Array.isArray(raw) ? raw.join("/") : raw;
    const objectPath = `/objects/${wildcardPath}`;
    const objectFile = await objectStorageService.getObjectEntityFile(objectPath);

    // --- Protected route example (uncomment when using replit-auth) ---
    // if (!req.isAuthenticated()) {
    //   res.status(401).json({ error: "Unauthorized" });
    //   return;
    // }
    // const canAccess = await objectStorageService.canAccessObjectEntity({
    //   userId: req.user.id,
    //   objectFile,
    //   requestedPermission: ObjectPermission.READ,
    // });
    // if (!canAccess) {
    //   res.status(403).json({ error: "Forbidden" });
    //   return;
    // }

    const response = await objectStorageService.downloadObject(objectFile);

    res.status(response.status);
    response.headers.forEach((value, key) => res.setHeader(key, value));

    if (response.body) {
      const nodeStream = Readable.from(response.body);
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      req.log.warn({ err: error }, "Object not found");
      res.status(404).json({ error: "Object not found" });
      return;
    }
    req.log.error({ err: error }, "Error serving object");
    res.status(500).json({ error: "Failed to serve object" });
  }
});

export default router;
