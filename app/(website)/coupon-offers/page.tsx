import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BackendPage } from "@/components/backend-page";
import { PageLoader } from "@/components/page-loader";
import { getStorefrontCoupons, StorefrontPage } from "@/components/storefront-page";
import { getCategories } from "@/lib/catalog-api";

export const metadata: Metadata = {
  title: "Coupon offers | FreshBasket",
  description: "Browse active FreshBasket coupon codes for your next order.",
};

async function CouponOffersPage() {
  await connection();
  const [categories, coupons] = await Promise.all([getCategories(), getStorefrontCoupons()]);
  return <StorefrontPage page="coupon-offers" query="" category="" categories={categories} coupons={coupons} />;
}

export default function Page() {
  return <Suspense fallback={<PageLoader label="Loading coupon offers…" />}>
    <BackendPage load={CouponOffersPage} />
  </Suspense>;
}
