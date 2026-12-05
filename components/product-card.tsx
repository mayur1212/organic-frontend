"use client";

import Link from "next/link";
import { money, shop, type Product } from "@/lib/catalog";
import { setCart, toggleWishlist, useStore } from "@/lib/store";
import { art } from "@/lib/website-content";

export function ProductQuantity({ product, quantity }: { product: Product; quantity: number }) {
  return <div className="quantity-control" aria-label={product.name + " quantity"}>
    {quantity > 0 && <>
      <button aria-label={`Remove one ${product.name}`} onClick={() => setCart(product.id, -1)}>−</button>
      <span aria-live="polite">{quantity}</span>
    </>}
    <button aria-label={`Add one ${product.name}`} disabled={quantity >= product.stock} onClick={() => setCart(product.id, 1, product)}>+</button>
  </div>;
}

export function ProductCard({ product, brand }: { product: Product; brand?: string }) {
  const { wishlist, cart } = useStore();
  const saved = wishlist.includes(product.id);
  const quantity = cart[product.id] ?? 0;
  const offer = product.mrp > product.price ? Math.round(100 * (product.mrp - product.price) / product.mrp) : 0;
  const href = `/product/${product.id}`;

  return <article className="product-card">
    <div className="product-media">
      <Link href={href} className="product-art" aria-label={product.name} style={{ backgroundImage: `url(${JSON.stringify(product.imageUrl || art(product.image))})` }} />
      {offer > 0 && <span className="offer-badge">{offer}% off</span>}
      <button className="favorite" aria-label={saved ? "Remove from wishlist" : "Save to wishlist"} aria-pressed={saved} onClick={() => toggleWishlist(product)}>{saved ? "♥" : "♡"}</button>
      <div className="media-quantity">{product.stock || quantity ? <ProductQuantity product={product} quantity={quantity} /> : <small>Out of stock</small>}</div>
    </div>
    <div className="product-copy">
      <span className="product-brand">{brand || shop.name}</span>
      <Link href={href}><strong>{product.name}</strong></Link><small>{product.size}</small>
      <div className="price"><strong>{money(product.price)}</strong>{offer > 0 && <del>{money(product.mrp)}</del>}</div>
    </div>
  </article>;
}
