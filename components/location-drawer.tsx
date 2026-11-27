"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { DeliveryLocation } from "@/lib/delivery-location";
import { ShopDialog } from "./shop-dialog";
import { useAddressSuggestions, useCurrentDeliveryLocation } from "./delivery-location-hooks";

type Mode = "current" | "manual";

export function LocationDrawer({ current, onSave, onDismiss }: {
  current?: DeliveryLocation;
  onSave: (location: DeliveryLocation) => void;
  onDismiss: () => void;
}) {
  const [mode, setMode] = useState<Mode>(current ? "manual" : "current");
  const [match, setMatch] = useState(current);
  const [address, setAddress] = useState(current?.addressLine ?? current?.address ?? "");
  const [city, setCity] = useState(current?.city ?? "");
  const [state, setState] = useState(current?.state ?? "");
  const [pin, setPin] = useState(current?.pin ?? "");
  const [error, setError] = useState("");
  const [gpsNotice, setGpsNotice] = useState("");
  const [checking, setChecking] = useState(false);
  const check = useRef<AbortController | null>(null);
  const addressInput = useRef<HTMLTextAreaElement>(null);
  const { query, search, suggestions, searchMessage } = useAddressSuggestions();

  const fill = useCallback((location: DeliveryLocation) => {
    setMatch(location);
    setAddress(location.addressLine ?? location.address);
    setCity(location.city ?? "");
    setState(location.state ?? "");
    setPin(location.pin ?? "");
    setError("");
  }, []);
  const { locate, cancel, pending, message } = useCurrentDeliveryLocation(fill);

  useEffect(() => {
    const timer = current ? undefined : window.setTimeout(locate, 0);
    return () => {
      window.clearTimeout(timer);
      check.current?.abort();
    };
  }, [current, locate]);

  function chooseManual() {
    if (mode === "current") {
      setGpsNotice(message);
      cancel();
      setMode("manual");
      setError("");
    }
  }

  function chooseCurrent() {
    search("");
    setMode("current");
    setError("");
    setGpsNotice("");
    locate();
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checking || pending) return;
    const trimmedAddress = address.trim();
    const trimmedCity = city.trim();
    const trimmedState = state.trim();
    if (!trimmedAddress || !trimmedCity || !trimmedState || !/^[1-9][0-9]{5}$/.test(pin)) {
      setError("Enter your street address, city, state and a valid 6-digit PIN code.");
      return;
    }
    const controller = new AbortController();
    check.current = controller;
    setChecking(true);
    setError("");
    try {
      const response = await fetch("/api/delivery-location/availability?" + new URLSearchParams({ pin }), {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(7000)]),
      });
      if (!response.ok) throw new Error("Delivery availability lookup failed");
      const { available } = await response.json() as { available: boolean };
      if (controller.signal.aborted) return;
      if (!available) {
        setError("Delivery is currently unavailable for this PIN code.");
        return;
      }
      const sameLocation = match && trimmedAddress.includes(match.addressLine ?? match.address)
        && trimmedCity === match.city && trimmedState === match.state && pin === match.pin;
      const parts = new Set(trimmedAddress.split(",").map((part) => part.trim().toLowerCase()));
      const extra = [trimmedCity, trimmedState, pin].filter((part) => !parts.has(part.toLowerCase()));
      try {
        onSave({
          address: [trimmedAddress, ...extra].join(", "),
          addressLine: trimmedAddress, city: trimmedCity, state: trimmedState, pin,
          label: sameLocation ? match.label : trimmedCity,
          point: sameLocation ? match.point : undefined,
        });
      } catch {
        setError("Couldn’t save the address on this device. Check your browser storage settings and try again.");
      }
    } catch {
      if (!controller.signal.aborted) setError("Couldn’t check delivery availability. Please try again.");
    } finally {
      if (!controller.signal.aborted) setChecking(false);
    }
  }

  return <ShopDialog className="offers-drawer location-drawer" titleId="location-title" onDismiss={onDismiss}>
    <header className="location-header">
      <span className="location-header-pin" aria-hidden="true" />
      <h2 id="location-title">Select delivery location</h2>
      <button type="button" className="dialog-close" aria-label="Close location picker" onClick={onDismiss}>×</button>
    </header>
    <form onSubmit={save} onChange={() => setError("")}>
      <div className="location-body">
        <div className="location-options" role="group" aria-label="Address entry method">
          <button type="button" className="location-live location-option" aria-pressed={mode === "current"}
            disabled={Boolean(pending) || checking} onClick={chooseCurrent}>
            <span className="location-target" aria-hidden="true" />
            <span>Use current location<small>Fill your delivery address automatically</small></span>
          </button>
          <button type="button" className="location-live location-option" aria-pressed={mode === "manual"}
            disabled={checking} onClick={chooseManual}>
            <span className="location-edit-icon" aria-hidden="true">✎</span>
            <span>Enter address manually<small>Search for your area or type your address</small></span>
          </button>
        </div>
        <p className="location-feedback" role="status">{mode === "current" ? message : gpsNotice}</p>
        <fieldset className="location-fields" disabled={checking || Boolean(pending)}>
          <legend>Delivery address details</legend>
          {mode === "manual" && <div className="location-address">
            <label htmlFor="location-search">Search address or area</label>
            <input id="location-search" type="search" autoComplete="off" maxLength={180}
              placeholder="e.g. Kothrud, Pune" value={query} onChange={(event) => search(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
                if (event.key === "Escape" && suggestions.length) { event.preventDefault(); search(""); }
              }} />
            {suggestions.length > 0 && <ul className="location-suggestions" aria-label="Suggested delivery addresses">
              {suggestions.map((location) => <li key={location.address}>
                <button type="button" onClick={() => { fill(location); search(""); addressInput.current?.focus(); }}>
                  <strong>{location.label}</strong><small>{location.address}</small>
                </button>
              </li>)}
            </ul>}
            <small className="location-search-status" role="status">{searchMessage}</small>
          </div>}
          <div className="location-address">
            <label htmlFor="location-address-line">Delivery address</label>
            <textarea id="location-address-line" ref={addressInput} autoComplete="street-address" rows={2} maxLength={300} required
              placeholder="Flat or building, street and area" value={address} onChange={(event) => setAddress(event.target.value)} />
          </div>
          <div className="location-address-parts">
            <label className="location-address">City<input autoComplete="address-level2" maxLength={80} required value={city} onChange={(event) => setCity(event.target.value)} /></label>
            <label className="location-address">State<input autoComplete="address-level1" maxLength={80} required value={state} onChange={(event) => setState(event.target.value)} /></label>
            <label className="location-address">PIN code<input autoComplete="postal-code" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} required value={pin} onChange={(event) => setPin(event.target.value)} /></label>
          </div>
        </fieldset>
        {error && <p className="location-error" role="alert">{error}</p>}
      </div>
      <div className="location-actions">
        <button type="submit" className="primary" disabled={checking || Boolean(pending)}>{checking ? "Checking delivery…" : "Save location"}</button>
      </div>
    </form>
  </ShopDialog>;
}
