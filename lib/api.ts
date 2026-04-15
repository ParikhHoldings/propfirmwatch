import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function ok<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, init);
}

export function apiError(
  message: string,
  status: number,
  extra?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json({ error: message, ...extra }, { status });
}

/** Wraps a route handler and converts thrown errors into structured JSON responses. */
export function handler<T>(fn: () => Promise<T>) {
  return async (): Promise<Response> => {
    try {
      const result = await fn();
      if (result instanceof Response) return result;
      return NextResponse.json(result);
    } catch (err) {
      if (err instanceof ZodError) {
        return apiError("Invalid request", 400, { issues: err.issues });
      }
      if (err instanceof Error && err.message.includes("Missing required environment variables")) {
        return apiError("Server misconfigured", 503, { detail: err.message });
      }
      // eslint-disable-next-line no-console
      console.error("[api] unhandled error:", err);
      return apiError("Internal server error", 500);
    }
  };
}
