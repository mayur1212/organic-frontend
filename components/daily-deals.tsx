"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { homepageSectionLabels, topDealsPath } from "@/lib/homepage-products";

const dayMs = 24 * 60 * 60 * 1000;
const indiaOffsetMs = (5 * 60 + 30) * 60 * 1000;

function nextMidnight(time: number) {
  return (Math.floor((time + indiaOffsetMs) / dayMs) + 1) * dayMs - indiaOffsetMs;
}

function DealsCountdown({ loadedAt }: { loadedAt: number }) {
  const router = useRouter();
  const [time, setTime] = useState(loadedAt);
  const firstRefresh = nextMidnight(loadedAt);

  useEffect(() => {
    let refreshAt = firstRefresh;
    const interval = window.setInterval(() => {
      const now = Date.now();
      setTime(now);
      if (now >= refreshAt) {
        refreshAt = nextMidnight(now);
        router.refresh();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [firstRefresh, router]);

  const remaining = Math.ceil((nextMidnight(time) - time) / 1000);
  const units = [
    { label: "Days", value: Math.floor(remaining / 86_400) },
    { label: "Hrs", value: Math.floor(remaining / 3600) % 24 },
    { label: "Min", value: Math.floor(remaining / 60) % 60 },
    { label: "Sec", value: remaining % 60 },
  ];

  return <div className="daily-deals-countdown" role="timer" aria-label="Time until deals refresh at midnight IST">
    <span className="daily-deals-clock-label">Refreshes in</span>
    <div className="daily-deals-clock">
      {units.map(({ label, value }) => <span key={label} className="daily-deals-unit">
        <b>{String(value).padStart(2, "0")}</b>
        <span>{label}</span>
      </span>)}
    </div>
  </div>;
}

export function DailyDeals({ children, loadedAt }: { children: ReactNode[]; loadedAt: number }) {
  const track = useRef<HTMLDivElement>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);

  useEffect(() => {
    const scroller = track.current;
    if (!scroller) return;
    const updateControls = () => {
      setCanGoBack(scroller.scrollLeft > 1);
      setCanGoForward(scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1);
    };
    const resize = new ResizeObserver(updateControls);
    resize.observe(scroller);
    scroller.addEventListener("scroll", updateControls, { passive: true });
    return () => {
      resize.disconnect();
      scroller.removeEventListener("scroll", updateControls);
    };
  }, [children.length]);

  function scroll(direction: number) {
    const scroller = track.current;
    if (scroller) scroller.scrollBy({ left: direction * scroller.clientWidth });
  }

  return <section className="section daily-deals" aria-labelledby="daily-deals-title">
    <h2 id="daily-deals-title">{homepageSectionLabels["top-deals"]}</h2>
    <DealsCountdown loadedAt={loadedAt} />
    <div className="daily-deals-carousel">
      {(canGoBack || canGoForward) && <div className="daily-deals-arrows">
        <button type="button" aria-label="Previous deals" aria-controls="daily-deals-products"
          disabled={!canGoBack} onClick={() => scroll(-1)}><FiChevronLeft aria-hidden="true" /></button>
        <button type="button" aria-label="Next deals" aria-controls="daily-deals-products"
          disabled={!canGoForward} onClick={() => scroll(1)}><FiChevronRight aria-hidden="true" /></button>
      </div>}
      <div id="daily-deals-products" className="daily-deals-track deal-product-cards" ref={track} tabIndex={0}
        role="group" aria-label="Deal products">
        {children}
      </div>
    </div>
    <Link href={topDealsPath} prefetch={false} className="daily-deals-link" aria-label="View all deals">
      View all <FiChevronRight aria-hidden="true" />
    </Link>
  </section>;
}
