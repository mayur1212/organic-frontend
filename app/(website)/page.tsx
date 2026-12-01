import { Suspense } from "react";
import Link from "next/link";
import { CategoryTiles } from "@/components/category-tiles";
import { BackendPage } from "@/components/backend-page";
import { PageLoader } from "@/components/page-loader";
import { connection } from "next/server";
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
  const categories = await getHomeCategories();
  if (!categories.length) return null;

  return <section className="section home-categories">
    <div className="section-head"><h2>Explore Categories</h2><Link href="/categories">View all</Link></div>
    <CategoryTiles categories={categories} />
  </section>;
}

async function HomeStorefront() {
  await connection();
  const [categories, { popular, deals }] = await Promise.all([getCategories(), getHomepageProducts()]);
  return <StorefrontPage page="home" query="" category="" categories={categories} catalogProducts={popular}
    homeDeals={deals} homeCategories={<Suspense fallback={null}><BackendPage load={HomeCategories} /></Suspense>} homeBanners={
    <Suspense fallback={null}><HomeBanners /></Suspense>
  } />;
}

export default function Home() {
  return <Suspense fallback={<PageLoader label="Loading storefront…" />}>
    <BackendPage load={HomeStorefront} />
  </Suspense>;
}
