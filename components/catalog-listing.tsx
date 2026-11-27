"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { shop, type Category, type Product } from "@/lib/catalog";

export function CatalogListing({ products, categories, category, query, renderCard }: {
  products: Product[];
  categories: Category[];
  category: string;
  query: string;
  renderCard: (product: Product) => ReactNode;
}) {
  const [search, setSearch] = useState(query);
  const [selectedTypes, setTypes] = useState<string[]>([]);
  const [selectedBrands, setBrands] = useState<string[]>([]);
  const [offersOnly, setOffersOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState("");
  const typeName = (id: string) => categories.find((item) => item.id === id)?.name ?? id;
  const brandName = (item: Product) => categories.find((entry) => entry.id === item.category)?.brand || shop.name;
  const collection = products;
  const types = [...new Set(collection.map((item) => item.category))];
  const brands = [...new Set(collection.map(brandName))].sort();
  const result = collection.filter((item) =>
    [item.name, typeName(item.category), brandName(item)].join(" ").toLowerCase().includes(search.trim().toLowerCase())
    && (!selectedTypes.length || selectedTypes.includes(item.category))
    && (!selectedBrands.length || selectedBrands.includes(brandName(item)))
    && (!offersOnly || item.price < item.mrp)
    && (!availableOnly || item.stock > 0),
  );
  if (sort) result.sort((a, b) => sort === "low" ? a.price - b.price : b.price - a.price);

  function clear() {
    setSearch("");
    setTypes([]);
    setBrands([]);
    setOffersOnly(false);
    setAvailableOnly(false);
    setSort("");
  }

  function toggle(values: string[], value: string) {
    return values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value];
  }

  return <section className="catalog-layout" aria-label="Product catalog">
    <aside className="catalog-sidebar" aria-label="Product filters">
      <div className="filter-heading"><h2>Filters</h2><button onClick={clear}>Clear filters</button></div>
      <input className="filter-search" type="search" aria-label="Search this collection" placeholder="Search this collection" value={search} onChange={(event) => setSearch(event.target.value)} />
      <details open><summary>Product type</summary>
        {types.map((id) => <label key={id}><input type="checkbox" checked={selectedTypes.includes(id)} onChange={() => setTypes(toggle(selectedTypes, id))} />{typeName(id)} <small>({collection.filter((item) => item.category === id).length})</small></label>)}
      </details>
      <details open><summary>Brand</summary>
        {brands.map((brand) => <label key={brand}><input type="checkbox" checked={selectedBrands.includes(brand)} onChange={() => setBrands(toggle(selectedBrands, brand))} />{brand} <small>({collection.filter((item) => brandName(item) === brand).length})</small></label>)}
      </details>
      <details open><summary>Offers & availability</summary>
        <label><input type="checkbox" checked={offersOnly} onChange={(event) => setOffersOnly(event.target.checked)} /> On sale</label>
        <label><input type="checkbox" checked={availableOnly} onChange={(event) => setAvailableOnly(event.target.checked)} /> In stock</label>
      </details>
    </aside>
    <div className="catalog-results">
      <div className="catalog-toolbar">
        <div className="catalog-tabs">{category && <Link href="/categories">Browse categories</Link>}{category ? <h2>All products <span>({collection.length})</span></h2> : <h1>All products <span>({collection.length})</span></h1>}</div>
        <label>Sort by <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="">Relevance</option><option value="low">Price low to high</option><option value="high">Price high to low</option></select></label>
      </div>
      <p className="catalog-count" aria-live="polite">{result.length} {result.length === 1 ? "product" : "products"}{search && ` matching “${search}”`}</p>
      {result.length ? <div className="products catalog-products">{result.map(renderCard)}</div> : <div className="panel"><p>No products match these filters.</p><button className="outline" onClick={clear}>Reset filters</button></div>}
    </div>
  </section>;
}
