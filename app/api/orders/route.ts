import { forwardOrder } from "@/lib/order-proxy";

export async function POST(request: Request) {
  return forwardOrder(request, "orders");
}
