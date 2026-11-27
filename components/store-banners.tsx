import Link from "next/link";
import { entriesForSection, type WebsiteEntry } from "@/lib/website-content";
import { BannerCarousels } from "./banner-slider";

export function StoreBanners({ content }: { content: WebsiteEntry[] }) {
  const active = content.filter((entry) => entry.active);
  const announcements = entriesForSection(active, "announcement");
  const banners = active.filter((entry) => entry.desktopImage || entry.mobileImage);
  const main = entriesForSection(banners, "main");
  const side = entriesForSection(banners, "side");

  return <>
    {announcements.map((entry) => <div className="announcement" key={entry.id} style={{ backgroundColor: entry.backgroundColor, color: entry.textColor }}>
      {entry.redirectUrl && !entry.buttonText
        ? <Link href={entry.redirectUrl}>{entry.title}</Link>
        : <span>{entry.title}</span>}
      {entry.redirectUrl && entry.buttonText && <Link href={entry.redirectUrl}>{entry.buttonText}</Link>}
    </div>)}
    {(main.length > 0 || side.length > 0) && <BannerCarousels main={main} side={side} />}
  </>;
}
