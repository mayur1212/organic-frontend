import "server-only";
import { cache } from "react";
import { type Category, type Product, type ProductDetail } from "./catalog";
import { BackendNotFound, requestBackend } from "./backend-api";
import type { HomepageProducts } from "./homepage-products";

export const getCategories = cache(async () => {
  const result = await requestBackend<{ data: Category[] }>("categories");
  return result.data;
});

export async function getHomeCategories() {
  const result = await requestBackend<{ data: Category[] }>("categories/home");
  return result.data;
}

export async function getCatalogProducts(category = "", limit?: number) {
  const filter = new URLSearchParams({ limit: String(limit ?? 100) });
  if (category) filter.set("category", category);
  type ProductPage = { data: Product[]; pagination: { totalPages: number } };
  const first = await requestBackend<ProductPage>(`products?${filter}`);
  if (limit || first.pagination.totalPages <= 1) return first.data;

  const products = [...first.data];
  for (let start = 2; start <= first.pagination.totalPages; start += 5) {
    const pages = Array.from({ length: Math.min(5, first.pagination.totalPages - start + 1) }, (_, index) =>
      requestBackend<ProductPage>(`products?${filter}&page=${start + index}`),
    );
    for (const page of await Promise.all(pages)) products.push(...page.data);
  }
  return products;
}

export async function getCatalogProduct(id: string) {
  try {
    const result = await requestBackend<{ data: ProductDetail }>(`products/${encodeURIComponent(id)}`);
    return result.data;
  } catch (error) {
    if (error instanceof BackendNotFound) return undefined;
    throw error;
  }
}

export async function getPopularProducts() {
  const result = await requestBackend<{ data: Product[] }>("products/popular");
  return result.data;
}

async function getLegacyTopDeals() {
  try {
    const offers = await getCatalogProducts("offers", 24);
    return { products: offers.filter((product) => product.stock > 0).slice(0, 12), loadedAt: Date.now() };
  } catch (error) {
    console.warn("Could not load homepage deals", error instanceof Error ? error.message : error);
  }
}

export async function getHomepageProducts() {
  try {
    const { data } = await requestBackend<{ data: HomepageProducts }>("homepage-products");
    return { popular: data["popular-picks"], deals: { products: data["top-deals"], loadedAt: Date.now() } };
  } catch (error) {
    if (!(error instanceof BackendNotFound)) throw error;
    const [popular, deals] = await Promise.all([getPopularProducts(), getLegacyTopDeals()]);
    return { popular, deals };
  }
}
