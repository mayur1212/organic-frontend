import "server-only";
import { unstable_rethrow } from "next/navigation";

export class BackendUnavailable extends Error {
  constructor() {
    super("The store service is temporarily unavailable. Please try again.");
  }
}

export async function fetchBackendJson(url: string, options: RequestInit = {}) {
  const attempts = (options.method ?? "GET") === "GET" ? 2 : 1;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url, { ...options, cache: "no-store", signal: AbortSignal.timeout(7000) });
      if (response.status < 500) {
        return { ok: response.ok, status: response.status, payload: await response.json() };
      }
      await response.body?.cancel();
    } catch (error) {
      unstable_rethrow(error);
    }
  }
  throw new BackendUnavailable();
}
