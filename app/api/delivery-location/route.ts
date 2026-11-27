import type { DeliveryLocation } from "@/lib/delivery-location";

type GeoapifyPlace = Partial<Record<"formatted" | "address_line1" | "country_code" | "name" | "suburb" | "district" | "city" | "county" | "state" | "postcode" | "result_type", string>> & {
  lat?: number;
  lon?: number;
  distance?: number;
};

const headers = { "Cache-Control": "no-store" };

async function lookup(endpoint: "autocomplete" | "reverse", params: Record<string, string>, signal: AbortSignal): Promise<GeoapifyPlace[]> {
  const apiKey = process.env.GEOAPIFY_API_KEY;
  if (!apiKey) throw new Error("Geoapify is not configured");
  const query = new URLSearchParams({ ...params, format: "json", apiKey });
  const response = await fetch("https://api.geoapify.com/v1/geocode/" + endpoint + "?" + query, {
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
  });
  if (!response.ok) throw new Error("Geoapify lookup failed");
  const { results } = await response.json() as { results: GeoapifyPlace[] };
  return results.filter((place) => place.country_code?.toLowerCase() === "in");
}

function normalizePin(value?: string) {
  return value?.replace(/\s+/g, "");
}

function toLocations(results: GeoapifyPlace[]) {
  const locations = new Map<string, DeliveryLocation>();
  for (const place of results) {
    const address = place.formatted?.trim();
    if (!address || locations.has(address)) continue;
    locations.set(address, {
      address,
      addressLine: [...new Set([place.address_line1, place.suburb || place.district].filter(Boolean))].join(", ") || undefined,
      label: place.suburb || place.district || place.city || place.name || address,
      city: place.city || place.county,
      state: place.state,
      pin: normalizePin(place.postcode),
      point: typeof place.lat === "number" && typeof place.lon === "number" ? { lat: place.lat, lng: place.lon } : undefined,
    });
  }
  return [...locations.values()];
}

function normalizeSearch(value: string) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function matchesSearchName(place: GeoapifyPlace, text: string) {
  const name = normalizeSearch(place.address_line1 ?? "");
  return Boolean(name) && (text === name || text === normalizeSearch(name + " " + (place.city ?? "")));
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 3 || query.length > 180) return Response.json({ locations: [] }, { headers });

  try {
    const pin = query.match(/\b[1-9][0-9]{2}\s?[0-9]{3}\b/u)?.[0];
    const text = normalizeSearch(pin ? query.replace(pin, "") : query);
    const results = await lookup("autocomplete", { text: query, filter: "countrycode:in", limit: "8" }, request.signal);
    const matches = results.filter((place) => !pin || normalizePin(place.postcode) === normalizePin(pin));
    matches.sort((a, b) => Number(matchesSearchName(b, text)) - Number(matchesSearchName(a, text)));
    const locations = toLocations(matches).slice(0, 5);
    return Response.json({ locations }, { headers });
  } catch {
    return Response.json({ message: "Address suggestions are unavailable." }, { status: 502, headers });
  }
}

export async function POST(request: Request) {
  const point = await request.json().catch(() => null);
  if (!point || !Number.isFinite(point.lat) || Math.abs(point.lat) > 90
    || !Number.isFinite(point.lng) || Math.abs(point.lng) > 180) {
    return Response.json({ message: "Invalid coordinates." }, { status: 400, headers });
  }

  try {
    const results = await lookup("reverse", {
      lat: String(point.lat), lon: String(point.lng), type: "street", limit: "5",
    }, request.signal);
    const nearbyStreets = results.filter((place) => place.result_type === "street"
      && typeof place.distance === "number" && place.distance <= 150);
    nearbyStreets.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    const [match] = toLocations(nearbyStreets);
    const location = match ? { ...match, point: { lat: point.lat, lng: point.lng } } : null;
    return Response.json({ location }, { headers });
  } catch {
    return Response.json({ message: "Address lookup is unavailable." }, { status: 502, headers });
  }
}
