import Link from "next/link";
import { connection } from "next/server";
import { cache, Suspense, type ComponentProps } from "react";
import { FiPercent } from "react-icons/fi";
import { requestBackend } from "@/lib/backend-api";
import type { Coupon } from "@/lib/coupons";
import { CouponTicket } from "./coupon-offers";
import { ShopFooter } from "./shop-footer";
import { Storefront } from "./storefront";
import { WebsiteLogoImage } from "./website-logo-image";

const getStorefrontLogo = cache(async () => {
  await connection();
  return requestBackend<{ data: string | null }>("website-logo").then(({ data }) => data).catch((error: unknown) => {
    console.warn("Could not load the website logo", error instanceof Error ? error.message : error);
    return null;
  });
});

export async function getStorefrontCoupons() {
  await connection();
  return requestBackend<{ data: Coupon[] }>("coupons").then(({ data }) => data).catch((error: unknown) => {
    console.warn("Could not load coupon offers", error instanceof Error ? error.message : error);
    return null;
  });
}

function DefaultBrand() {
  return <><span className="brand-icon" aria-hidden="true">✿</span> Fresh<span>Basket</span></>;
}

async function StorefrontLogo() {
  const logo = await getStorefrontLogo();
  return logo ? <WebsiteLogoImage image={logo} alt="" /> : <DefaultBrand />;
}

function CouponLink({ current, coupon }: { current: boolean; coupon?: Coupon }) {
  return <Link href="/coupon-offers" className="coupon coupon-ticket" prefetch={false}
    aria-current={current ? "page" : undefined}
    aria-label={coupon ? `Coupon offers, ${coupon.discountPercent}% off with code ${coupon.code}` : undefined}>
    {coupon ? <CouponTicket coupon={coupon} />
      : <span className="coupon-ticket-placeholder"><FiPercent aria-hidden="true" /> Coupon offers</span>}
  </Link>;
}

async function FeaturedCouponLink({ current }: { current: boolean }) {
  const coupons = await getStorefrontCoupons();
  return <CouponLink current={current} coupon={coupons?.[0]} />;
}

export function StorefrontPage(props: Omit<ComponentProps<typeof Storefront>, "brand" | "couponLink" | "footer">) {
  const brand = <Suspense fallback={<DefaultBrand />}><StorefrontLogo /></Suspense>;
  const current = props.page === "coupon-offers";
  const couponLink = props.coupons === undefined
    ? <Suspense fallback={<CouponLink current={current} />}><FeaturedCouponLink current={current} /></Suspense>
    : <CouponLink current={current} coupon={props.coupons?.[0]} />;

  return <Storefront {...props} brand={brand} couponLink={couponLink} footer={<ShopFooter brand={brand} />} />;
}
