import "server-only";
import { NextResponse } from "next/server";
import { sessionCookie, sessionToken } from "./session";

const headers = { "Cache-Control": "no-store" };

export async function forwardOrder(request: Request, path: string) {
  const backend = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!backend) return Response.json({ message: "Store service is unavailable." }, { status: 503, headers });
  if (request.method !== "GET" && ["cross-site", "same-site"].includes(request.headers.get("Sec-Fetch-Site") ?? "")) {
    return Response.json({ message: "Invalid request origin." }, { status: 403, headers });
  }
  try {
    const requestHeaders = new Headers({ "Content-Type": "application/json" });
    const token = await sessionToken();
    if (token) requestHeaders.set("Authorization", "Bearer " + token);
    const response = await fetch(backend + "/api/" + path, {
      method: request.method,
      headers: requestHeaders,
      body: request.method === "GET" ? undefined : await request.text(),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const payload = await response.json();
    if ((path === "account/login" || path === "account/register") && response.ok) {
      const { token: issued, sessionAge, ...safePayload } = payload;
      const result = NextResponse.json(safePayload, { status: response.status, headers });
      result.cookies.set(sessionCookie, issued, {
        httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: sessionAge,
      });
      return result;
    }
    const result = NextResponse.json(payload, { status: response.status, headers });
    const staffSignInRequired = (path === "admin/staff-password" || path === "admin/staff-accounts") && payload.signInRequired === true;
    if (response.ok && (path === "account/logout" || staffSignInRequired)) {
      result.cookies.delete(sessionCookie);
    }
    return result;
  } catch {
    return Response.json({ message: "Store service is temporarily unavailable. Please try again." }, { status: 502, headers });
  }
}
