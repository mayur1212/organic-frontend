"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { resolveIndianAddress, searchIndianAddresses, type DeliveryLocation } from "@/lib/delivery-location";

export function useCurrentDeliveryLocation(onResolve: (location: DeliveryLocation) => void) {
  const [pending, setPending] = useState<"gps" | "address" | null>(null);
  const [message, setMessage] = useState("");
  const request = useRef<AbortController | null>(null);
  const cancel = useCallback(() => {
    request.current?.abort();
    setPending(null);
    setMessage("");
  }, []);
  useEffect(() => () => request.current?.abort(), []);

  const locate = useCallback(() => {
    if (!window.isSecureContext || !navigator.geolocation) {
      setMessage("Automatic location needs HTTPS or localhost. Enter your delivery address below.");
      return;
    }

    cancel();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setPending("gps");
    setMessage("");

    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      if (signal.aborted) return;
      if (coords.accuracy > 100) {
        setPending(null);
        setMessage(`Your device location is only accurate to about ${Math.round(coords.accuracy)} m. Try again or enter your address manually.`);
        return;
      }
      setPending("address");
      try {
        const result = await resolveIndianAddress(
          { lat: coords.latitude, lng: coords.longitude },
          AbortSignal.any([signal, AbortSignal.timeout(10000)]),
        );
        if (signal.aborted) return;
        if (result) {
          onResolve(result);
          setMessage("Address filled in from a nearby street. Confirm it and add your flat or building details.");
        } else {
          setMessage("We couldn’t find a nearby street address. Enter your delivery address manually.");
        }
      } catch {
        if (!signal.aborted) setMessage("Address lookup is unavailable. Try again or enter your delivery address below.");
      } finally {
        if (!signal.aborted) setPending(null);
      }
    }, (error) => {
      if (signal.aborted) return;
      setPending(null);
      setMessage(error.code === error.PERMISSION_DENIED
        ? "Location permission was denied. Allow it in your browser or enter your delivery address below."
        : "Your device couldn’t get its location. Turn on location services and try again, or enter your address below.");
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  }, [cancel, onResolve]);

  return { locate, cancel, pending, message: pending === "gps" ? "Getting your current location…" : pending === "address" ? "Finding your address…" : message };
}

export function useAddressSuggestions() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<DeliveryLocation[]>([]);
  const [searchMessage, setSearchMessage] = useState("");
  const search = useCallback((value: string) => {
    setSuggestions([]);
    setSearchMessage("");
    setQuery(value);
  }, []);

  useEffect(() => {
    if (query.length < 3 || query.length > 180) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const matches = await searchIndianAddresses(query, controller.signal);
        if (controller.signal.aborted) return;
        setSuggestions(matches);
        setSearchMessage(matches.length ? `${matches.length} suggested addresses.` : "No matching areas. You can enter the address manually.");
      } catch {
        if (!controller.signal.aborted) setSearchMessage("Suggestions are unavailable. You can enter the address manually.");
      }
    }, 400);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return { query, search, suggestions, searchMessage };
}
