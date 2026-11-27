import type { ComponentProps } from "react";
import { requestBackend } from "@/lib/backend-api";
import { Storefront } from "./storefront";

export async function StorefrontPage(props: Omit<ComponentProps<typeof Storefront>, "logo">) {
  const logo = await requestBackend<{ data: string | null }>("website-logo").then(
    ({ data }) => data,
    (error: unknown) => {
      console.error("Could not load the website logo", error);
      return null;
    },
  );
  return <Storefront {...props} logo={logo} />;
}
