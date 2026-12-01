import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-ibm-plex-sans",
});

export const metadata: Metadata = {
  title: "FreshBasket | Groceries & everyday essentials",
  description: "Shop fresh groceries, pantry staples and household essentials.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" className={ibmPlexSans.variable}><body>{children}</body></html>;
}
