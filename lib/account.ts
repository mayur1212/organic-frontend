export type Account = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin" | "sales";
};

export const signInPath = "/my-account?signin=1";

export const accountHome: Record<Account["role"], string> = {
  customer: "/my-account",
  admin: "/admin/dashboard",
  sales: "/admin/leads",
};

export async function apiRequest<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch("/api/" + path, {
    method, headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store",
  });
  const payload = await response.json();
  if (!response.ok || !payload.success) throw new Error(payload.message || "The request could not be completed.");
  return payload as T;
}
