"use client";

import { useRef } from "react";
import type { Category, Product } from "@/lib/catalog";
import { ProductCard } from "./product-card";

export function SimilarProducts({ products, categories }: { products: Product[]; categories: Category[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const brands = new Map(categories.map(({ id, brand }) => [id, brand]));

  function scroll(direction: number) {
    const track = trackRef.current;
    track?.scrollBy({ left: direction * track.clientWidth, behavior: "auto" });
  }

  return <section className="product-similar" aria-labelledby="similar-title">
    <div className="section-head">
      <h2 id="similar-title">Similar products</h2>
      {products.length > 1 && <div className="inline">
        <button className="outline" aria-label="Previous products" onClick={() => scroll(-1)}>←</button>
        <button className="outline" aria-label="Next products" onClick={() => scroll(1)}>→</button>
      </div>}
    </div>
    <div className="product-similar-track" ref={trackRef} tabIndex={0} aria-label="Similar products list">
      {products.map((product) => <ProductCard key={product.id} product={product} brand={brands.get(product.category)} />)}
    </div>
  </section>;
}
