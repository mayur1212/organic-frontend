"use server";

import { revalidatePath } from "next/cache";
import { requestBackend } from "./backend-api";
import type { Coupon } from "./coupons";

export type CouponOperation =
  | { type: "list" }
  | { type: "save"; id?: string; fields: Omit<Coupon, "id"> }
  | { type: "delete"; id: string };

type CouponResult = { coupons: Coupon[] } | { saved: Coupon } | { deleted: string } | { error: string };
const couponId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function manageCoupons(operation: CouponOperation): Promise<CouponResult> {
  try {
    if (operation.type === "list") {
      const { data } = await requestBackend<{ data: Coupon[] }>("coupons", { admin: true });
      return { coupons: data };
    }

    if (operation.id !== undefined && !couponId.test(operation.id)) return { error: "Invalid coupon." };
    if (operation.type === "save") {
      const { data } = await requestBackend<{ data: Coupon }>(operation.id ? `coupons/${operation.id}` : "coupons", {
        admin: true,
        method: operation.id ? "PUT" : "POST",
        body: operation.fields,
      });
      revalidatePath("/coupon-offers");
      return { saved: data };
    }

    if (operation.type === "delete" && operation.id) {
      await requestBackend(`coupons/${operation.id}`, { admin: true, method: "DELETE" });
      revalidatePath("/coupon-offers");
      return { deleted: operation.id };
    }
    return { error: "Invalid coupon operation." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The coupon request failed." };
  }
}
