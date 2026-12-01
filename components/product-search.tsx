"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type KeyboardEvent } from "react";
import type { Product } from "@/lib/catalog";

type Suggestion = Pick<Product, "id" | "name" | "size">;
type Lookup = { term: string; products: Suggestion[]; error?: boolean };

export function ProductSearch({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState(initialQuery);
  const [focused, setFocused] = useState(false);
  const [lookup, setLookup] = useState<Lookup>();
  const [highlight, setHighlight] = useState(-1);
  const term = value.trim();
  const open = focused && Boolean(term);
  const current = lookup?.term === term ? lookup : undefined;
  const results = current?.products ?? [];

  useEffect(() => {
    if (!open || current) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ search: term, limit: "6" });
        const response = await fetch(`/api/products?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Product search failed");
        const payload = await response.json() as { success: boolean; data: Suggestion[] };
        if (!payload.success || !Array.isArray(payload.data)) throw new Error("Invalid search response");
        if (!controller.signal.aborted) setLookup({ term, products: payload.data });
      } catch {
        if (!controller.signal.aborted) setLookup({ term, products: [], error: true });
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [current, open, term]);

  function close() {
    setFocused(false);
    setHighlight(-1);
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "Enter" && open && results[highlight]) {
      event.preventDefault();
      router.push(`/product/${encodeURIComponent(results[highlight].id)}`);
      close();
      return;
    }
    if (!term || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;

    event.preventDefault();
    setFocused(true);
    if (!results.length) return;
    const next = event.key === "ArrowDown"
      ? (highlight + 1) % results.length
      : highlight <= 0 ? results.length - 1 : highlight - 1;
    setHighlight(next);
    document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
  }

  return <form action="/products" className="search" role="search"
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}
    onSubmit={close}>
    <button className="search-submit" type="submit" aria-label="Search products"><span className="search-icon" aria-hidden="true" /></button>
    <input type="search" name="q" placeholder="Search for anything" value={value} maxLength={200}
      autoComplete="off" role="combobox" aria-label="Search products" aria-autocomplete="list"
      aria-expanded={open} aria-controls={open ? listId : undefined}
      aria-activedescendant={open && results[highlight] ? `${listId}-${highlight}` : undefined}
      onFocus={() => {
        if (current?.error) setLookup(undefined);
        setFocused(true);
      }}
      onChange={(event) => {
        setValue(event.target.value);
        setHighlight(-1);
        setFocused(true);
      }}
      onKeyDown={handleKeys} />
    {open && <div className="search-suggestions">
      <div id={listId} role="listbox" aria-label="Matching products">
        {results.map((product, index) => <Link key={product.id} id={`${listId}-${index}`}
          href={`/product/${encodeURIComponent(product.id)}`} role="option"
          aria-selected={index === highlight} tabIndex={-1}
          onMouseDown={(event) => event.preventDefault()} onClick={close} prefetch={false}>
          <strong>{product.name}</strong>
          {product.size && <span>{product.size}</span>}
        </Link>)}
      </div>
      {results.length === 0 && <p role="status">
        {!current ? "Searching…" : current.error ? "Suggestions are unavailable. Press Enter to search." : "No matching products."}
      </p>}
    </div>}
  </form>;
}
