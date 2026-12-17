import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({
  path: fileURLToPath(new URL("../.env", import.meta.url)),
});

import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import session from "express-session";
import pg from "pg";
import connectPgSimple from "connect-pg-simple";
// Dynamically load routes so we can use the real database when it is configured.
let router;
const useMockDatabase = process.env.USE_MOCK_DB === "true";
if (process.env.DATABASE_URL && !useMockDatabase) {
  router = (await import("./routes")).default;
} else {
  router = (await import("./routes/mock")).default;
}
import { logger } from "./lib/logger";

declare module "express-session" {
  interface SessionData {
    isAdmin?:    boolean;
    loginTime?:  number;
  }
}

const isProduction = process.env.NODE_ENV === "production";
const frontendOrigins = (
  process.env.FRONTEND_URL ||
  "https://malnad-granites-and-marbles.vercel.app"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""));

const allowedOrigins = new Set([
  ...frontendOrigins,
  "http://localhost:4173",
  "http://localhost:5173",
  "http://127.0.0.1:4173",
  "http://127.0.0.1:5173",
]);

const databaseUrl = process.env.DATABASE_URL;
if (isProduction && !databaseUrl) {
  throw new Error("DATABASE_URL must be set in production.");
}

// Require a real session secret in all environments
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error("SESSION_SECRET must be set and at least 32 characters long.");
}

const app: Express = express();
if (isProduction) {
  app.set("trust proxy", 1);
}

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

// CORS — only allow same origin in production
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin) || !isProduction) {
        callback(null, true);
        return;
      }
      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const PgSessionStore = connectPgSimple(session);
const sessionStore = databaseUrl
  ? new PgSessionStore({
      pool: new pg.Pool({ connectionString: databaseUrl }),
      tableName: "session",
      createTableIfMissing: true,
    })
  : undefined;

app.use(
  session({
    secret:            sessionSecret,
    resave:            false,
    saveUninitialized: false,
    store:             sessionStore,
    name:              "mgm.sid",        // non-default cookie name
    cookie: {
      secure:   isProduction,
      httpOnly: true,
      sameSite: "lax",
      maxAge:   8 * 60 * 60 * 1000,
    },
  }),
);

// Security headers
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (isProduction) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

app.use("/api", router);

export default app;
