import { NextRequest } from "next/server";
import { createSession, SESSION_COOKIE } from "@/server/session";

export const BASE = "http://localhost:3000";

export function login(userId: string): string {
  const sessionId = createSession(userId);
  if (!sessionId) throw new Error(`unknown demo user ${userId}`);
  return sessionId;
}

interface RequestOptions {
  method?: string;
  sessionId?: string;
  body?: unknown;
  rawBody?: string;
  headers?: Record<string, string>;
}

export function makeRequest(path: string, options: RequestOptions = {}): NextRequest {
  const headers: Record<string, string> = { ...options.headers };
  if (options.sessionId) headers.cookie = `${SESSION_COOKIE}=${options.sessionId}`;
  if (options.body !== undefined || options.rawBody !== undefined) {
    headers["content-type"] ??= "application/json";
    headers.origin ??= BASE;
  }
  return new NextRequest(`${BASE}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.rawBody ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
  });
}

export const params = <T extends Record<string, string>>(value: T) => ({ params: Promise.resolve(value) });
