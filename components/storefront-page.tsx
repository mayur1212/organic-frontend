import type { ComponentProps } from "react";
import { requestBackend } from "@/lib/backend-api";
import type { Coupon } from "@/lib/coupons";
import { Storefront } from "./storefront";

export async function StorefrontPage(props: Omit<ComponentProps<typeof Storefront>, "logo" | "coupons">) {
  const [logo, coupons] = await Promise.all([
    requestBackend<{ data: string | null }>("website-logo").then(({ data }) => data).catch((error: unknown) => {
      console.warn("Could not load the website logo", error instanceof Error ? error.message : error);
      return null;
    }),
    requestBackend<{ data: Coupon[] }>("coupons").then(({ data }) => data).catch((error: unknown) => {
      console.warn("Could not load coupon offers", error instanceof Error ? error.message : error);
      return null;
    }),
  ]);
  return <Storefront {...props} logo={logo} coupons={coupons} />;
}
