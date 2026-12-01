import { Suspense } from "react";
import { connection } from "next/server";
import { BackendPage } from "@/components/backend-page";
import { PageLoader } from "@/components/page-loader";
import { StorefrontPage } from "@/components/storefront-page";
import { getCategories } from "@/lib/catalog-api";

async function Categories() {
  await connection();
  const categories = await getCategories();
  return <StorefrontPage page="categories" query="" category="" categories={categories} />;
}

export default function Page() {
  return <Suspense fallback={<PageLoader label="Loading categories…" />}>
    <BackendPage load={Categories} />
  </Suspense>;
}
