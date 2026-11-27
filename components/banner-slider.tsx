"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type Ref } from "react";
import { type WebsiteEntry } from "@/lib/website-content";

const autoplayDelay = 5_000;

export function BannerCarousels({ main, side }: { main: WebsiteEntry[]; side: WebsiteEntry[] }) {
  const [mainSlide, setMainSlide] = useState(0);
  const [sideSlide, setSideSlide] = useState(0);
  const mainRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);
  const mainCount = main.length;
  const sideCount = side.length;
  useEffect(() => {
    if (mainCount < 2 && sideCount < 2) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let mainTurn = true;
    const interval = setInterval(() => {
      const count = mainTurn ? mainCount : sideCount;
      const banner = mainTurn ? mainRef.current : sideRef.current;
      const advance = mainTurn ? setMainSlide : setSideSlide;
      mainTurn = !mainTurn;

      if (count > 1 && !reducedMotion.matches && !banner?.matches(":hover, :focus-within")) {
        advance((current) => (current + 1) % count);
      }
    }, autoplayDelay);
    return () => clearInterval(interval);
  }, [mainCount, sideCount]);

  return <section className={`campaigns${mainCount && sideCount ? "" : " campaigns-single"}`} aria-label="Featured offers">
    {mainCount > 0 && <BannerSlider entries={main} main slide={mainSlide} setSlide={setMainSlide} bannerRef={mainRef} />}
    {sideCount > 0 && <BannerSlider entries={side} slide={sideSlide} setSlide={setSideSlide} bannerRef={sideRef} />}
  </section>;
}

function BannerSlider({ entries, main, slide, setSlide, bannerRef }: {
  entries: WebsiteEntry[];
  main?: boolean;
  slide: number;
  setSlide: (slide: number) => void;
  bannerRef: Ref<HTMLDivElement>;
}) {
  const count = entries.length;
  const index = slide % count;
  const entry = entries[index];
  const label = main ? "Main banner" : "Side banner";

  const image = <picture className="banner-visual">
    {entry.mobileImage && <source media="(max-width: 1024px)" srcSet={entry.mobileImage} />}
    <img src={entry.desktopImage || entry.mobileImage} alt="" />
  </picture>;

  return <div ref={bannerRef} className={main ? "hero" : "premium"} role="region" aria-label={label}>
    {entry.redirectUrl
      ? <Link className="banner-image-link" href={entry.redirectUrl} aria-label={`Open ${label.toLowerCase()} ${index + 1}`}>{image}</Link>
      : image}
    {count > 1 && main && <div className="banner-arrows">
      <button type="button" aria-label="Previous main banner" onClick={() => setSlide((index + count - 1) % count)}>‹</button>
      <button type="button" aria-label="Next main banner" onClick={() => setSlide((index + 1) % count)}>›</button>
    </div>}
    {count > 1 && main && <div className="banner-dots" aria-label={`${label} slides`}>
      {entries.map((item, position) => <button key={item.id} type="button" aria-label={`Show ${label.toLowerCase()} ${position + 1}`}
        aria-pressed={position === index} onClick={() => setSlide(position)} />)}
    </div>}
  </div>;
}
