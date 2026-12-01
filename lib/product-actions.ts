"use server";

import { revalidatePath } from "next/cache";
import { requestBackend } from "./backend-api";
import { isCategorySlug, type AdminProduct } from "./catalog";
import { topDealsPath } from "./homepage-products";

type ProductInput = Omit<AdminProduct, "image"> & { expectedStock?: number };
type ProductOperation = { type: "list" } | { type: "create" | "update"; product: ProductInput } | { type: "delete"; id: string };

export async function manageProducts(operation: ProductOperation): Promise<{
  products?: AdminProduct[]; product?: AdminProduct; error?: string;
}> {
  try {
    if (operation.type === "list") {
      const result = await requestBackend<{ data: AdminProduct[] }>("products", { admin: true });
      return { products: result.data };
    }
    const id = operation.type === "delete" ? operation.id : operation.product.id;
    if (operation.type !== "create" && !isCategorySlug(id)) return { error: "Invalid product ID." };
    const result = await requestBackend<{ data?: AdminProduct }>(operation.type === "create" ? "products" : `products/${id}`, {
      admin: true,
      method: operation.type === "create" ? "POST" : operation.type === "update" ? "PUT" : "DELETE",
      body: operation.type === "delete" ? undefined : operation.product,
    });
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(topDealsPath);
    revalidatePath("/product/" + (result.data?.id ?? id));
    revalidatePath("/categories/[slug]", "page");
    revalidatePath("/admin/dashboard");
    return { product: result.data };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Product request failed." };
  }
}
