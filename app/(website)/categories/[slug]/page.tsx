import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BackendPage } from "@/components/backend-page";
import { PageLoader } from "@/components/page-loader";
import { StorefrontPage } from "@/components/storefront-page";
import { getCatalogProducts, getCategories } from "@/lib/catalog-api";
import { isCategorySlug } from "@/lib/catalog";

async function CategoryPage({ params, searchParams }: PageProps<"/categories/[slug]">) {
  const [{ slug }, filters] = await Promise.all([params, searchParams]);
  if (!isCategorySlug(slug)) notFound();
  const categories = await getCategories();
  const category = categories.find((item) => item.id === slug);
  if (!category) notFound();
  const products = await getCatalogProducts(category.id);
  const query = typeof filters.q === "string" ? filters.q : "";
  return <StorefrontPage key={`${slug}:${query}`} page="category" query={query} category={slug}
    categories={categories} catalogProducts={products} />;
}

export default function Page(props: PageProps<"/categories/[slug]">) {
  return <Suspense fallback={<PageLoader label="Loading collection…" />}>
    <BackendPage load={() => CategoryPage(props)} />
  </Suspense>;
}
