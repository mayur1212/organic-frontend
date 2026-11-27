import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FreshBasket | Groceries & everyday essentials",
  description: "Shop fresh groceries, pantry staples and household essentials.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
