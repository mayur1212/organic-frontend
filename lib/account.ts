export type Account = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin" | "sales";
};

export type StaffRole = "admin" | "sales";
export type StaffAccount = Omit<Account, "role"> & { role: StaffRole };

export const signInPath = "/my-account?signin=1";

export const accountHome: Record<Account["role"], string> = {
  customer: "/my-account",
  admin: "/admin/dashboard",
  sales: "/admin/leads",
};

export class ApiRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function apiRequest<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch("/api/" + path, {
    method, headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store",
  });
  const payload = await response.json();
  if (!response.ok || !payload.success) throw new ApiRequestError(payload.message || "The request could not be completed.", response.status);
  return payload as T;
}
