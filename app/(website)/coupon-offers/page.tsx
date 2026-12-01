import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BackendPage } from "@/components/backend-page";
import { PageLoader } from "@/components/page-loader";
import { StorefrontPage } from "@/components/storefront-page";
import { getCategories } from "@/lib/catalog-api";

export const metadata: Metadata = {
  title: "Coupon offers | FreshBasket",
  description: "Browse active FreshBasket coupon codes for your next order.",
};

async function CouponOffersPage() {
  await connection();
  return <StorefrontPage page="coupon-offers" query="" category="" categories={await getCategories()} />;
}

export default function Page() {
  return <Suspense fallback={<PageLoader label="Loading coupon offers…" />}>
    <BackendPage load={CouponOffersPage} />
  </Suspense>;
}
