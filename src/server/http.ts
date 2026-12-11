import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import type { AppError, ErrorCode, Result, Viewer } from "@/domain/types";
import { viewerFromRequest } from "./session";

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 400,
  INVALID_TRANSITION: 409,
  LIMIT_REACHED: 429,
  CONFLICT: 409,
  NETWORK: 503,
  INTERNAL: 500,
};

export function errorResponse(error: AppError): NextResponse {
  return NextResponse.json({ error }, { status: STATUS_BY_CODE[error.code] });
}

export function toResponse<T>(result: Result<T>, successStatus = 200): NextResponse {
  return result.ok
    ? NextResponse.json({ data: result.data }, { status: successStatus })
    : errorResponse(result.error);
}

export function requireViewer(request: NextRequest): Viewer | NextResponse {
  return (
    viewerFromRequest(request) ??
    errorResponse({ code: "UNAUTHENTICATED", message: "請先登入" })
  );
}

export const MAX_BODY_BYTES = 16 * 1024;

export function rejectCrossSite(request: NextRequest): NextResponse | null {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  const sameOrigin = origin === request.nextUrl.origin || (origin === null && fetchSite === "same-origin");
  return sameOrigin ? null : errorResponse({ code: "FORBIDDEN", message: "不允許跨站請求" });
}

export async function parseJsonBody<S extends z.ZodType>(
  request: NextRequest,
  schema: S,
): Promise<{ ok: true; data: z.infer<S> } | { ok: false; response: NextResponse }> {
  const crossSite = rejectCrossSite(request);
  if (crossSite) return { ok: false, response: crossSite };
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return { ok: false, response: errorResponse({ code: "VALIDATION", message: "內容太大" }) };
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return {
      ok: false,
      response: errorResponse({ code: "VALIDATION", message: "Content-Type 必須是 application/json" }),
    };
  }
  const raw: unknown = await request.json().catch(() => undefined);
  const parsed = schema.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data };
  const fields: Record<string, string[]> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path.join(".") || "_";
    fields[key] = [...(fields[key] ?? []), issue.message];
  }
  return {
    ok: false,
    response: errorResponse({ code: "VALIDATION", message: "輸入資料格式不正確", fields }),
  };
}
