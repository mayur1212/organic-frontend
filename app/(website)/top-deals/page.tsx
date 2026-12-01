import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BackendPage } from "@/components/backend-page";
import { PageLoader } from "@/components/page-loader";
import { StorefrontPage } from "@/components/storefront-page";
import { getCategories, getHomepageProducts } from "@/lib/catalog-api";
import { homepageSectionLabels } from "@/lib/homepage-products";

export const metadata: Metadata = {
  title: `${homepageSectionLabels["top-deals"]} | FreshBasket`,
  description: "Browse the products featured in today’s top deals.",
};

async function TopDealsPage() {
  await connection();
  const [categories, { deals }] = await Promise.all([getCategories(), getHomepageProducts()]);
  const products = categories.some(({ id }) => id === "offers") ? deals?.products ?? [] : [];
  return <StorefrontPage page="top-deals" query="" category="" categories={categories} catalogProducts={products} />;
}

export default function Page() {
  return <Suspense fallback={<PageLoader label="Loading top deals…" />}>
    <BackendPage load={TopDealsPage} />
  </Suspense>;
}
