"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { DeliveryLocation } from "@/lib/delivery-location";
import { useAddressSuggestions, useCurrentDeliveryLocation } from "./delivery-location-hooks";

export function DeliveryAddressInput({ current, autoLocate, onResolve }: {
  current?: DeliveryLocation;
  autoLocate: boolean;
  onResolve?: (location: DeliveryLocation) => void;
}) {
  const [address, setAddress] = useState(current?.address ?? "");
  const id = useId();
  const { query, search, suggestions, searchMessage } = useAddressSuggestions();
  const matchedAddress = useRef(current?.address);
  const fill = useCallback((location: DeliveryLocation) => {
    matchedAddress.current = location.address;
    setAddress(location.address);
    onResolve?.(location);
  }, [onResolve]);
  const { locate, cancel, pending, message } = useCurrentDeliveryLocation(fill);

  useEffect(() => {
    if (!autoLocate) return;
    const timer = window.setTimeout(locate, 0);
    return () => window.clearTimeout(timer);
  }, [autoLocate, locate]);

  return <>
    <button type="button" className="location-live" disabled={Boolean(pending)} onClick={() => { search(""); locate(); }}>
      <span className="location-target" aria-hidden="true" />
      <span>Use current location<small>Fill your delivery address automatically</small></span>
    </button>
    <p className="location-feedback" role="status">
      {message}
    </p>
    <div className="location-address">
      <label htmlFor={id}>Delivery address</label>
      <textarea id={id} name="Address" autoComplete="street-address" rows={3} value={address}
        placeholder="Flat or building, street, area, city and PIN code" required
        onKeyDown={(event) => { if (event.key === "Escape" && suggestions.length) { event.preventDefault(); search(""); } }}
        onChange={(event) => {
          cancel();
          const value = event.target.value;
          setAddress(value);
          const nextQuery = matchedAddress.current && value.includes(matchedAddress.current) ? "" : value.trim();
          if (nextQuery !== query) search(nextQuery);
        }} />
      {suggestions.length > 0 && <ul className="location-suggestions" aria-label="Suggested delivery addresses">
        {suggestions.map((location) => <li key={location.address}>
          <button type="button" onClick={() => {
            search("");
            fill(location);
            document.getElementById(id)?.focus();
          }}>
            <strong>{location.label}</strong>
            <small>{location.address}</small>
          </button>
        </li>)}
      </ul>}
      <small className="location-search-status" role="status">{searchMessage}</small>
    </div>
  </>;
}
