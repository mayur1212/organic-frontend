import { forwardOrder } from "@/lib/order-proxy";

export async function GET(request: Request, context: RouteContext<"/api/crm/[resource]">) {
  const { resource } = await context.params;
  if (resource !== "leads" && resource !== "summary") return new Response(null, { status: 404 });
  return forwardOrder(request, "admin/" + resource);
}

export async function POST(request: Request, context: RouteContext<"/api/crm/[resource]">) {
  if ((await context.params).resource !== "enquiries") return new Response(null, { status: 404 });
  return forwardOrder(request, "enquiries");
}

export async function PUT(request: Request, context: RouteContext<"/api/crm/[resource]">) {
  if ((await context.params).resource !== "leads") return new Response(null, { status: 404 });
  return forwardOrder(request, "admin/leads");
}
