export type Coupon = { id: string; code: string; discountPercent: number };

export const legacyCouponCode = "FRESH10";

export function couponDiscount(subtotal: number, coupon: Coupon) {
  // Keep the original whole-rupee rounding for FRESH10. Other offers round to the nearest paisa.
  if (coupon.code === legacyCouponCode && coupon.discountPercent === 10) return Math.round(subtotal / 1000) * 100;
  return Math.round(subtotal * coupon.discountPercent / 100);
}
