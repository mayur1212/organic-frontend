import { forwardOrder } from "@/lib/order-proxy";

export async function POST(request: Request, context: RouteContext<"/api/orders/[action]">) {
  const { action } = await context.params;
  if (!["verify", "reconcile", "resume"].includes(action)) return new Response(null, { status: 404 });
  return forwardOrder(request, "orders/" + action);
}

export async function GET(request: Request, context: RouteContext<"/api/orders/[action]">) {
  const { action } = await context.params;
  if (action === "status") return forwardOrder(request, "orders/status");
  if (action !== "admin") return new Response(null, { status: 404 });
  return forwardOrder(request, "admin/orders");
}

export async function PUT(request: Request, context: RouteContext<"/api/orders/[action]">) {
  if ((await context.params).action !== "admin") return new Response(null, { status: 404 });
  return forwardOrder(request, "admin/orders");
}
