import "server-only";

import { sessionToken } from "./session";

export class BackendNotFound extends Error {}

type BackendOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  admin?: boolean;
};

export async function requestBackend<T>(path: string, options: BackendOptions = {}): Promise<T> {
  const url = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  const token = options.admin ? await sessionToken() : undefined;
  if (options.admin && !token) throw new Error("Please sign in as an administrator.");
  if (!url) {
    throw new Error("Backend API is not configured.");
  }
  const response = await fetch(`${url}/api/${options.admin ? "admin/" : ""}${path}`, {
    method: options.method ?? "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
    headers: {
      ...(options.admin ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const payload = await response.json();
  if (response.status === 404) throw new BackendNotFound(payload.message || "Entry not found.");
  if (!response.ok || !payload.success) {
    throw new Error(response.status < 500 ? payload.message || "Backend request failed." : "Backend is temporarily unavailable.");
  }
  return payload as T;
}
