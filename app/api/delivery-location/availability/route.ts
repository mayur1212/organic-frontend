import { indianPinPattern, isDeliveryAvailable } from "@/lib/delivery-availability";

export async function GET(request: Request) {
  const pin = new URL(request.url).searchParams.get("pin") ?? "";
  const headers = { "Cache-Control": "no-store" };
  if (!indianPinPattern.test(pin)) {
    return Response.json({ message: "Enter a valid 6-digit PIN code." }, { status: 400, headers });
  }
  return Response.json({ available: isDeliveryAvailable(pin) }, { headers });
}
