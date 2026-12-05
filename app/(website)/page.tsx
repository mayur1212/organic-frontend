import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { CategoryTiles } from "@/components/category-tiles";
import { BackendPage } from "@/components/backend-page";
import { DailyDeals } from "@/components/daily-deals";
import { PageLoader } from "@/components/page-loader";
import { ProductCard } from "@/components/product-card";
import { StorefrontPage } from "@/components/storefront-page";
import { StoreBanners } from "@/components/store-banners";
import { requestWebsiteContent } from "@/lib/website-content-api";
import { getCategories, getHomeCategories, getHomepageProducts } from "@/lib/catalog-api";
import type { WebsiteEntry } from "@/lib/website-content";

async function HomeBanners() {
  await connection();
  const content = await requestWebsiteContent<WebsiteEntry[]>("").catch((error: unknown) => {
    console.warn("Could not load homepage website content", error);
    return [];
  });
  return <StoreBanners content={content} />;
}

async function HomeCategories() {
  await connection();
  const categories = await getHomeCategories();
  if (!categories.length) return null;

  return <section className="section home-categories">
    <div className="section-head"><h2>Explore Categories</h2><Link href="/categories">View all</Link></div>
    <CategoryTiles categories={categories} />
  </section>;
}

async function getNavigationCategories() {
  await connection();
  try {
    const categories = await getCategories();
    return categories.map(({ id, name, headerVisible }) => ({ id, name, headerVisible }));
  } catch (error) {
    console.warn("Could not load homepage navigation", error instanceof Error ? error.message : error);
    return [];
  }
}

async function HomeProducts() {
  await connection();
  const [categories, { popular, deals }] = await Promise.all([getCategories(), getHomepageProducts()]);
  const brands = new Map(categories.map(({ id, brand }) => [id, brand]));
  return <>
    {popular.length > 0 && <section className="section">
      <div className="section-head"><h2>Popular picks</h2><Link href="/products">Shop all</Link></div>
      <div className="products">{popular.map((product) => <ProductCard key={product.id} product={product} brand={brands.get(product.category)} />)}</div>
    </section>}
    {brands.has("offers") && deals && deals.products.length > 0 && <DailyDeals loadedAt={deals.loadedAt}>
      {deals.products.map((product) => <ProductCard key={product.id} product={product} brand={brands.get(product.category)} />)}
    </DailyDeals>}
  </>;
}

export default function Home() {
  return <StorefrontPage page="home" query="" category="" navigationCategories={getNavigationCategories()} homeContent={<>
    <Suspense fallback={<PageLoader inline label="Loading banners…" />}><HomeBanners /></Suspense>
    <Suspense fallback={<PageLoader inline label="Loading categories…" />}><BackendPage load={HomeCategories} /></Suspense>
    <Suspense fallback={<PageLoader inline label="Loading products…" />}><BackendPage load={HomeProducts} /></Suspense>
  </>} />;
}
