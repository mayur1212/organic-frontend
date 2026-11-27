type LocationPoint = { lat: number; lng: number };
export type DeliveryLocation = { label: string; address: string; addressLine?: string; point?: LocationPoint; city?: string; state?: string; pin?: string };

export async function resolveIndianAddress(point: LocationPoint, signal: AbortSignal): Promise<DeliveryLocation | null> {
  const response = await fetch("/api/delivery-location", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(point),
    signal,
  });
  if (!response.ok) throw new Error("Address lookup failed");

  const { location } = await response.json() as { location: DeliveryLocation | null };
  return location;
}

export async function searchIndianAddresses(query: string, signal: AbortSignal): Promise<DeliveryLocation[]> {
  const response = await fetch("/api/delivery-location?" + new URLSearchParams({ q: query }), { signal });
  if (!response.ok) throw new Error("Address suggestions failed");

  const { locations } = await response.json() as { locations: DeliveryLocation[] };
  return locations;
}
