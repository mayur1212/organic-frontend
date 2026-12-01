import "server-only";
import { cookies } from "next/headers";
import type { Account } from "./account";
import { BackendUnavailable, fetchBackendJson } from "./backend-fetch";

export const sessionCookie = "virar-session";

export async function sessionToken() {
  return (await cookies()).get(sessionCookie)?.value;
}

export async function currentAccount(): Promise<Account | null> {
  const token = await sessionToken();
  const backend = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!backend || !token) return null;
  const { ok, payload } = await fetchBackendJson(backend + "/api/account/session", {
    headers: { Authorization: "Bearer " + token },
  });
  if (!ok || !payload.success) throw new BackendUnavailable();
  return payload.account ?? null;
}
