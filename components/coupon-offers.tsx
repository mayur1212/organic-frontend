"use client";

import Link from "next/link";
import { useState } from "react";
import { FiCopy } from "react-icons/fi";
import type { Coupon } from "@/lib/coupons";

export function CouponTicket({ coupon, heading = false }: { coupon: Coupon; heading?: boolean }) {
  const Discount = heading ? "h2" : "span";

  return <>
    <Discount className="coupon-ticket-discount"><strong>{coupon.discountPercent}%</strong>{" "}<span>off</span></Discount>
    <span className="coupon-ticket-code">
      <span className="coupon-ticket-tag">
        <span>Use code</span>
        <code title={coupon.code}>{coupon.code}</code>
      </span>
    </span>
  </>;
}

function CouponCard({ coupon }: { coupon: Coupon }) {
  const [feedback, setFeedback] = useState("");

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setFeedback("Code copied. Paste it in your cart or at checkout.");
    } catch {
      setFeedback("Select the code to copy it.");
    }
  }

  return <article className="coupon-tile">
    <div className="coupon-ticket"><CouponTicket coupon={coupon} heading /></div>
    <div className="coupon-tile-actions">
      <button type="button" className="outline" aria-label={`Copy code ${coupon.code}`} onClick={() => void copyCode()}>
        <FiCopy aria-hidden="true" /> Copy code
      </button>
      <p className="coupon-copy-feedback" role="status">{feedback}</p>
    </div>
  </article>;
}

export function CouponOffers({ coupons }: { coupons: Coupon[] | null }) {
  return <section className="section coupon-offers">
    <nav className="category-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-current="page">Coupon offers</span></nav>
    <header className="coupon-offers-heading">
      <div>
        <h1>Coupon offers</h1>
        <p>Use one code per order to save on your products before delivery charges.</p>
      </div>
      <Link href="/products" className="primary">Shop products</Link>
    </header>
    {coupons?.length ? <div className="coupon-offers-grid">
      {coupons.map((coupon) => <CouponCard key={coupon.id} coupon={coupon} />)}
    </div> : <p className="panel coupon-empty">
      {coupons ? "There are no coupon offers right now." : "Coupon offers are temporarily unavailable. Try again shortly."}
    </p>}
  </section>;
}
