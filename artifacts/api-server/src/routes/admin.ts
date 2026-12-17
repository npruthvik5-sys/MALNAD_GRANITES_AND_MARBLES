import { Router, type IRouter } from "express";
import { AdminLoginBody } from "@workspace/api-zod";

const router: IRouter = Router();

// ── Security: require explicit env var, no insecure default ──
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD?.trim();
if (!ADMIN_PASSWORD) {
  throw new Error("ADMIN_PASSWORD environment variable must be set before starting the server.");
}

// ── Brute-force protection ───────────────────────────────────
// Track failed attempts per IP: { ip -> { count, lockedUntil } }
const loginAttempts = new Map<string, { count: number; lockedUntil: number }>();

const MAX_ATTEMPTS  = 5;           // lockout after 5 wrong passwords
const LOCKOUT_MS    = 15 * 60 * 1000; // 15 minutes
const ATTEMPT_RESET = 10 * 60 * 1000; // reset counter after 10 min of no attempts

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

  // Reset old entries automatically
  if (now - entry.lockedUntil > ATTEMPT_RESET) {
    loginAttempts.delete(ip);
    return { allowed: true };
  }

  return { allowed: true };
}

function recordFailure(ip: string): void {
  const now  = Date.now();
  const prev = loginAttempts.get(ip) ?? { count: 0, lockedUntil: 0 };
  const newCount = prev.count + 1;
  loginAttempts.set(ip, {
    count:        newCount,
    lockedUntil:  newCount >= MAX_ATTEMPTS ? now + LOCKOUT_MS : prev.lockedUntil,
  });
}

function clearAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

// ── Routes ───────────────────────────────────────────────────

router.post("/admin/login", async (req, res): Promise<void> => {
  const ip = getClientIp(req);
  const { allowed, retryAfterMs } = checkRateLimit(ip);

  if (!allowed) {
    const mins = Math.ceil((retryAfterMs ?? LOCKOUT_MS) / 60000);
    res.status(429).json({
      error: `Too many failed attempts. Try again in ${mins} minute${mins !== 1 ? "s" : ""}.`,
    });
    return;
  }

  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request." });
    return;
  }

  // Constant-time comparison to prevent timing attacks
  const provided = parsed.data.password;
  const expected = ADMIN_PASSWORD!;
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
  req.session!.isAdmin     = true;
  req.session!.loginTime   = Date.now();
  res.json({ isAdmin: true });
});

router.post("/admin/logout", async (req, res): Promise<void> => {
  req.session!.isAdmin   = false;
  req.session!.loginTime = undefined;
  res.sendStatus(204);
});

router.get("/admin/me", async (req, res): Promise<void> => {
  if (!req.session?.isAdmin) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  // Auto-expire sessions older than 8 hours
  const SESSION_MAX_AGE = 8 * 60 * 60 * 1000;
  if (req.session.loginTime && Date.now() - req.session.loginTime > SESSION_MAX_AGE) {
    req.session!.isAdmin = false;
    res.status(401).json({ error: "Session expired. Please log in again." });
    return;
  }

  res.json({ isAdmin: true });
});

export default router;
