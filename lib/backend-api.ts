import "server-only";

import { fetchBackendJson } from "./backend-fetch";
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
  const { ok, status, payload } = await fetchBackendJson(`${url}/api/${options.admin ? "admin/" : ""}${path}`, {
    method: options.method ?? "GET",
    headers: {
      ...(options.admin ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (status === 404) throw new BackendNotFound(payload.message || "Entry not found.");
  if (!ok || !payload.success) throw new Error(payload.message || "Backend request failed.");
  return payload as T;
}
