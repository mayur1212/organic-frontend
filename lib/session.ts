import "server-only";
import { cookies } from "next/headers";
import type { Account } from "./account";

export const sessionCookie = "virar-session";

export async function sessionToken() {
  return (await cookies()).get(sessionCookie)?.value;
}

export async function currentAccount(): Promise<Account | null> {
  const token = await sessionToken();
  const backend = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!backend || !token) return null;
  const response = await fetch(backend + "/api/account/session", {
    headers: { Authorization: "Bearer " + token }, cache: "no-store", signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error("The account service is temporarily unavailable.");
  return (await response.json()).account ?? null;
}
