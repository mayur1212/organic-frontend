import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BackendPage } from "@/components/backend-page";
import { PageLoader } from "@/components/page-loader";
import { footerPages } from "@/components/shop-footer";
import { StorefrontPage } from "@/components/storefront-page";
import { isCategorySlug } from "@/lib/catalog";
import { getCatalogProducts, getCatalogProduct, getCategories } from "@/lib/catalog-api";

const pages = ["products", "cart", "wishlist", "checkout", "my-account", "my-orders", "bulk-enquiry", "payment-success", "payment-failed"];

async function ShopPage({ params, searchParams }: PageProps<"/[...shop]">) {
  const { shop } = await params;
  const [page, slug] = shop;
  const isInfo = page === "info" && slug && Object.hasOwn(footerPages, slug);
  if (shop.length > 2 || (!isInfo && (page === "product" ? !slug : !pages.includes(page) || Boolean(slug)))) notFound();
  const query = ["products", "bulk-enquiry", "my-account"].includes(page) ? await searchParams : {};
  const accountTab = query.tab === "wishlist" || query.tab === "bulk-enquiry" ? query.tab : "my-orders";
  const [categories, products, detail] = await Promise.all([
    getCategories(),
    (["products", "cart", "checkout", "bulk-enquiry"].includes(page) || (page === "my-account" && accountTab === "bulk-enquiry")) ? getCatalogProducts() : undefined,
    page === "product" && slug && isCategorySlug(slug) ? getCatalogProduct(slug) : undefined,
  ]);
  if (page === "product" && !detail) notFound();
  const { galleryImages, ...product } = detail ?? { galleryImages: undefined };
  const similarProducts = detail
    ? (await getCatalogProducts(detail.category, 25))
      .filter((item) => item.id !== detail.id && item.active && item.stock > 0)
      .slice(0, 12)
    : undefined;
  return <StorefrontPage key={JSON.stringify([shop, query.q, query.signin, accountTab])} page={page} slug={slug} accountTab={accountTab} showSignIn={page === "my-account" && query.signin === "1"}
    query={page === "bulk-enquiry" && typeof query.product === "string" ? query.product : typeof query.q === "string" ? query.q : ""} category="" categories={categories}
    catalogProducts={products ?? similarProducts} catalogProduct={"id" in product ? product : undefined} productGallery={galleryImages} />;
}

export default function Page(props: PageProps<"/[...shop]">) {
  return <Suspense fallback={<PageLoader label="Loading storefront…" />}>
    <BackendPage load={() => ShopPage(props)} />
  </Suspense>;
}
