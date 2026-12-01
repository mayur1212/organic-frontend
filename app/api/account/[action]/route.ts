import { forwardOrder } from "@/lib/order-proxy";

export async function GET(request: Request, context: RouteContext<"/api/account/[action]">) {
  if ((await context.params).action !== "session") return new Response(null, { status: 404 });
  return forwardOrder(request, "account/session");
}

export async function POST(request: Request, context: RouteContext<"/api/account/[action]">) {
  const { action } = await context.params;
  if (action === "staff-accounts" || action === "staff-password") return forwardOrder(request, "admin/" + action);
  if (!["login", "register", "logout"].includes(action)) return new Response(null, { status: 404 });
  return forwardOrder(request, "account/" + action);
}

export async function PUT(request: Request, context: RouteContext<"/api/account/[action]">) {
  if ((await context.params).action !== "staff-accounts") return new Response(null, { status: 404 });
  return forwardOrder(request, "admin/staff-accounts");
}

export async function DELETE(request: Request, context: RouteContext<"/api/account/[action]">) {
  if ((await context.params).action !== "staff-accounts") return new Response(null, { status: 404 });
  return forwardOrder(request, "admin/staff-accounts");
}
