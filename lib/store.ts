"use client";

import { useSyncExternalStore } from "react";
import { createStore, type UnknownAction } from "redux";
import { products, shop, type Product } from "./catalog";
import { legacyCouponCode } from "./coupons";
import type { DeliveryLocation } from "./delivery-location";

type Store = {
  deliveryArea: string;
  deliveryLocation?: DeliveryLocation;
  locationPromptDismissed?: boolean;
  products: Product[];
  cart: Record<string, number>;
  wishlist: string[];
  coupon: string;
};

const initial: Store = { deliveryArea: shop.location, products, cart: {}, wishlist: [], coupon: "" };
const key = "freshbasket-demo-v1";
const store = createStore((state: Store = initial, action: UnknownAction): Store => {
  if (action.type === "store/replace") return action.payload as Store;
  return state;
});
let raw: string | null = null;

function syncStorage() {
  let next;
  try {
    next = localStorage.getItem(key);
  } catch {
    return;
  }
  if (next === raw) return;
  raw = next;
  let state = initial;
  try {
    if (next) {
      const saved = JSON.parse(next);
      const coupon = saved.coupon === true ? legacyCouponCode : saved.coupon;
      state = { ...initial, ...saved, coupon: typeof coupon === "string" ? coupon : "" };
    }
  } catch {
    // Use the defaults when persisted data is corrupt.
  }
  store.dispatch({ type: "store/replace", payload: state });
}

function subscribe(listener: () => void) {
  const unsubscribe = store.subscribe(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) syncStorage();
  };
  window.addEventListener("storage", onStorage);
  syncStorage();
  return () => {
    unsubscribe();
    window.removeEventListener("storage", onStorage);
  };
}

export function useStore() {
  return useSyncExternalStore(subscribe, store.getState, () => initial);
}

export function updateStore(update: (current: Store) => Store) {
  syncStorage();
  const next = update(store.getState());
  const serialized = JSON.stringify(next);
  localStorage.setItem(key, serialized);
  raw = serialized;
  store.dispatch({ type: "store/replace", payload: next });
}

export function toggleWishlist(product: Product) {
  updateStore((current) => ({
    ...current,
    products: current.products.some((item) => item.id === product.id) ? current.products : [...current.products, product],
    wishlist: current.wishlist.includes(product.id)
      ? current.wishlist.filter((id) => id !== product.id)
      : [...current.wishlist, product.id],
  }));
}

export function setCart(id: string, change: number, catalogProduct?: Product) {
  updateStore((current) => {
    const cart = { ...current.cart };
    const previous = current.products.find((item) => item.id === id);
    const product = catalogProduct ?? previous;
    const quantity = Math.min(product?.stock ?? 0, (cart[id] ?? 0) + change);
    if (quantity > 0) cart[id] = quantity;
    else delete cart[id];
    const products = catalogProduct && change > 0
      ? previous ? current.products.map((item) => item.id === id ? catalogProduct : item) : [...current.products, catalogProduct]
      : current.products;
    return { ...current, products, cart };
  });
}
