import { Request, Router } from "express";
import { AdminLoginBody } from "@workspace/api-zod";

const router = Router();

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD?.trim();
if (!ADMIN_PASSWORD) {
  throw new Error("ADMIN_PASSWORD environment variable must be set before starting the server.");
}

const MAX_ATTEMPTS  = 4;
const LOCKOUT_MS    = 15 * 60 * 1000;
const ATTEMPT_RESET = 10 * 60 * 1000;

const loginAttempts = new Map<string, { count: number; lockedUntil: number }>();

function getClientIp(req: any): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) return String(forwarded).split(",")[0].trim();
  return req.socket?.remoteAddress ?? "unknown";
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterMs?: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry) return { allowed: true };
  if (entry.lockedUntil > now) {
    return { allowed: false, retryAfterMs: entry.lockedUntil - now };
  }
  if (now - entry.lockedUntil > ATTEMPT_RESET) {
    loginAttempts.delete(ip);
    return { allowed: true };
  }
  return { allowed: true };
}

function recordFailure(ip: string): void {
  const now = Date.now();
  const prev = loginAttempts.get(ip) ?? { count: 0, lockedUntil: 0 };
  const newCount = prev.count + 1;
  loginAttempts.set(ip, {
    count: newCount,
    lockedUntil: newCount >= MAX_ATTEMPTS ? now + LOCKOUT_MS : prev.lockedUntil,
  });
}

function clearAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

type Product = {
  id: number;
  name: string;
  description?: string;
  price?: number | null;
  unit?: string;
  category?: string;
  imageUrl?: string | null;
  inStock?: boolean;
  featured?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

const now = () => new Date().toISOString();

const categories = [
  { id: 1, name: "Granite" },
  { id: 2, name: "Tiles" },
  { id: 3, name: "Bathware" },
  { id: 4, name: "Commodes" },
  { id: 5, name: "Tile Printing" },
];

const products: Product[] = [
  {
    id: 1,
    name: "Granite Black",
    description: "Polished black granite",
    price: 1200,
    unit: "per sq ft",
    category: "Granite",
    imageUrl: null,
    inStock: true,
    featured: true,
    createdAt: now(),
    updatedAt: now(),
  },
  {
    id: 2,
    name: "Vals White Tile",
    description: "Durable white tile",
    price: 250,
    unit: "per sq ft",
    category: "Tiles",
    imageUrl: null,
    inStock: true,
    featured: false,
    createdAt: now(),
    updatedAt: now(),
  },
];

let nextId = 3;
let nextCategoryId = 6;
const uploadedFiles = new Map<string, Buffer>();

function getObjectPathForUpload(name: string): string {
  const safeName = name.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return `/uploads/${Date.now()}-${Math.random().toString(36).slice(2)}-${safeName}`;
}

router.get("/healthz", (_req, res) => {
  res.json({ status: "ok" });
});

router.get("/categories", (_req, res) => {
  res.json(categories);
});

router.post("/categories", (req, res) => {
  if (!req.session?.isAdmin) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { name } = req.body as { name?: string };
  if (!name || typeof name !== "string") {
    res.status(400).json({ error: "Name is required." });
    return;
  }

  const category = { id: nextCategoryId++, name };
  categories.push(category);
  res.status(201).json(category);
});

router.delete("/categories/:id", (req, res) => {
  if (!req.session?.isAdmin) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = Number(req.params.id);
  const idx = categories.findIndex((c) => c.id === id);
  if (idx === -1) {
    res.status(404).json({ error: "Category not found" });
    return;
  }

  categories.splice(idx, 1);
  res.sendStatus(204);
});

router.post("/storage/uploads/request-url", async (req, res) => {
  const { name, size, contentType } = req.body as {
    name?: string;
    size?: number;
    contentType?: string;
  };

  if (!name || typeof name !== "string" || !contentType || typeof contentType !== "string") {
    res.status(400).json({ error: "Missing or invalid upload metadata." });
    return;
  }

  const objectPath = getObjectPathForUpload(name);
  const uploadURL = `${req.protocol}://${req.get("host")}/api/storage${objectPath}`;

  res.json({ uploadURL, objectPath });
});

router.put("/storage/uploads/*", async (req: Request<{ 0?: string | string[] }>, res) => {
  const raw = req.params[0];
  const filePath = Array.isArray(raw) ? raw.join("/") : raw ?? "";
  const objectPath = filePath.startsWith("uploads/") ? `/${filePath}` : `/uploads/${filePath}`;
  const normalizedPath = `/${filePath}`;

  const chunks: Buffer[] = [];
  req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
  req.on("end", () => {
    const buffer = Buffer.concat(chunks);
    uploadedFiles.set(objectPath, buffer);
    uploadedFiles.set(normalizedPath, buffer);
    res.sendStatus(201);
  });
  req.on("error", () => {
    res.status(500).json({ error: "Failed to receive upload." });
  });
});

router.put("/storage/objects/uploads/:id", async (req: Request, res) => {
  const normalizedPath = `/objects/uploads/${req.params.id}`;
  const chunks: Buffer[] = [];
  req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
  req.on("end", () => {
    const buffer = Buffer.concat(chunks);
    if (buffer.length === 0) {
      res.status(400).json({ error: "Empty upload body" });
      return;
    }
    uploadedFiles.set(normalizedPath, buffer);
    res.sendStatus(200);
  });
  req.on("error", () => {
    res.status(500).json({ error: "Failed to receive upload." });
  });
});

router.get("/storage/*", (req: Request<{ 0?: string | string[] }>, res) => {
  const raw = req.params[0];
  const filePath = Array.isArray(raw) ? raw.join("/") : raw;
  const objectPath = `/${filePath}`;

  const hasObject = uploadedFiles.has(objectPath);
  const fileBuffer = uploadedFiles.get(objectPath);
  if (!fileBuffer) {
    res.status(404).json({ error: "File not found" });
    return;
  }

  const contentType = req.headers["content-type"] || "application/octet-stream";
  res.setHeader("Content-Type", contentType as string);
  res.send(fileBuffer);
});

router.get("/products", (req, res) => {
  const { category, featured, search } = req.query as Record<string, string | undefined>;
  let out = products.slice();
  if (category) out = out.filter((p) => p.category === category);
  if (featured !== undefined) {
    const f = featured === "true";
    out = out.filter((p) => !!p.featured === f);
  }
  if (search) out = out.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  res.json(out);
});

router.get("/products/featured", (_req, res) => {
  res.json(products.filter((p) => p.featured).slice(0, 8));
});

router.get("/products/stats", (_req, res) => {
  const totalProducts = products.length;
  const inStockCount = products.filter((p) => p.inStock).length;
  const featuredCount = products.filter((p) => p.featured).length;
  const categoryCount = categories.length;
  const categoryBreakdown = Object.entries(
    products.reduce<Record<string, number>>((acc, p) => {
      const key = p.category ?? "Uncategorized";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {}),
  ).map(([category, count]) => ({ category, count }));

  res.json({ totalProducts, inStockCount, featuredCount, categoryCount, categoryBreakdown });
});

router.get("/products/:id", (req, res) => {
  const id = Number(req.params.id);
  const product = products.find((p) => p.id === id);
  if (!product) return res.status(404).json({ error: "Product not found" });
  res.json(product);
});

router.post("/products", (req, res) => {
  const body = req.body as any;
  const newProduct: Product = {
    id: nextId++,
    name: body.name || "New Product",
    description: body.description || "",
    price: body.price != null ? Number(body.price) : null,
    unit: body.unit || "per sq ft",
    category: body.category || "Uncategorized",
    imageUrl: body.imageUrl || null,
    inStock: body.inStock !== undefined ? !!body.inStock : true,
    featured: body.featured !== undefined ? !!body.featured : false,
    createdAt: now(),
    updatedAt: now(),
  };
  products.push(newProduct);
  res.status(201).json(newProduct);
});

router.patch("/products/:id", (req, res) => {
  const id = Number(req.params.id);
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) return res.status(404).json({ error: "Product not found" });
  const body = req.body as any;
  const updated = { ...products[idx], ...body, updatedAt: now() };
  products[idx] = updated;
  res.json(updated);
});

router.delete("/products/:id", (req, res) => {
  const id = Number(req.params.id);
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) return res.status(404).json({ error: "Product not found" });
  products.splice(idx, 1);
  res.sendStatus(204);
});

router.post("/admin/login", (req, res) => {
  const ip = getClientIp(req);
  const { allowed, retryAfterMs } = checkRateLimit(ip);
  if (!allowed) {
    const mins = Math.ceil((retryAfterMs ?? LOCKOUT_MS) / 60000);
    res.status(429).json({ error: `Too many failed attempts. Try again in ${mins} minute${mins !== 1 ? "s" : ""}.` });
    return;
  }

  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request." });
    return;
  }

  const provided = parsed.data.password;
  const expected = ADMIN_PASSWORD;
  let mismatch = provided.length !== expected.length;
  for (let i = 0; i < Math.max(provided.length, expected.length); i++) {
    if ((provided.charCodeAt(i) || 0) !== (expected.charCodeAt(i) || 0)) mismatch = true;
  }

  if (mismatch) {
    recordFailure(ip);
    const entry = loginAttempts.get(ip);
    const remaining = MAX_ATTEMPTS - (entry?.count ?? 0);
    res.status(401).json({
      error: remaining > 0
        ? `Incorrect password. ${remaining} attempt${remaining !== 1 ? "s" : ""} remaining.`
        : "Too many failed attempts. Account locked for 15 minutes.",
    });
    return;
  }

  clearAttempts(ip);
  req.session!.isAdmin = true;
  req.session!.loginTime = Date.now();
  res.json({ isAdmin: true });
});

router.post("/admin/logout", (_req, res) => {
  _req.session!.isAdmin = false;
  _req.session!.loginTime = undefined;
  res.sendStatus(204);
});

router.get("/admin/me", (req, res) => {
  if (!req.session?.isAdmin) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const SESSION_MAX_AGE = 8 * 60 * 60 * 1000;
  if (req.session.loginTime && Date.now() - req.session.loginTime > SESSION_MAX_AGE) {
    req.session!.isAdmin = false;
    res.status(401).json({ error: "Session expired. Please log in again." });
    return;
  }

  res.json({ isAdmin: true });
});

export default router;
