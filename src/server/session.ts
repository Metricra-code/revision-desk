import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import type { Viewer } from "@/domain/types";
import { DEMO_USERS, type DemoUser } from "./store";

export const SESSION_COOKIE = "rd_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8;

// 正式環境必須設定 SESSION_SECRET，讓每台機器都能驗證同一個 cookie；本機開發退回每次啟動隨機產生
const globalForSecret = globalThis as unknown as { __sessionSecret?: string };

function secret(): string {
  const fromEnv = process.env.SESSION_SECRET;
  if (fromEnv && fromEnv.length >= 32) return fromEnv;
  if (process.env.NODE_ENV === "production" && process.env.VERCEL) {
    throw new Error("SESSION_SECRET must be set (at least 32 characters) in production");
  }
  globalForSecret.__sessionSecret ??= randomBytes(32).toString("hex");
  return globalForSecret.__sessionSecret;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function toViewer(user: DemoUser): Viewer {
  return user.role === "studio"
    ? { role: "studio", userId: user.id, name: user.name }
    : { role: "client", userId: user.id, clientId: user.clientId!, name: user.name };
}

export function createSession(userId: string, now = Date.now()): string | null {
  if (!DEMO_USERS.some((u) => u.id === userId)) return null;
  const payload = `${userId}.${Math.floor(now / 1000) + SESSION_TTL_SECONDS}`;
  return `${payload}.${sign(payload)}`;
}

export function viewerFromSessionId(token: string | undefined, now = Date.now()): Viewer | null {
  const parts = token?.split(".");
  if (!parts || parts.length !== 3) return null;
  const [userId, expiresAt, signature] = parts;
  const expected = Buffer.from(sign(`${userId}.${expiresAt}`));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  if (Number(expiresAt) * 1000 < now) return null;
  const user = DEMO_USERS.find((u) => u.id === userId);
  return user ? toViewer(user) : null;
}

export function viewerFromRequest(request: NextRequest): Viewer | null {
  return viewerFromSessionId(request.cookies.get(SESSION_COOKIE)?.value);
}
