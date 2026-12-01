"use server";

import { revalidatePath } from "next/cache";
import { requestBackend } from "./backend-api";
import { isCategorySlug, type Category } from "./catalog";
import { topDealsPath } from "./homepage-products";

type CategoryOperation =
  | { type: "list" }
  | { type: "create" | "update"; category: Omit<Category, "image" | "showInHeader" | "headerVisible"> }
  | { type: "delete"; id: string };

export async function manageCategories(operation: CategoryOperation): Promise<{
  categories?: Category[]; category?: Category; headerLimit?: number | null; error?: string;
}> {
  try {
    if (operation.type === "list") {
      const result = await requestBackend<{ data: Category[]; headerLimit: number | null }>("categories", { admin: true });
      return { categories: result.data, headerLimit: result.headerLimit };
    }
    const id = operation.type === "delete" ? operation.id : operation.category.id;
    if (!isCategorySlug(id)) return { error: "Use lowercase letters, numbers and hyphens for the slug." };

    const route = operation.type === "create" ? "categories" : `categories/${id}`;
    const result = await requestBackend<{ data?: Category }>(route, {
      admin: true,
      method: operation.type === "create" ? "POST" : operation.type === "update" ? "PUT" : "DELETE",
      body: operation.type === "delete" ? undefined : operation.category,
    });
    revalidatePath("/");
    revalidatePath(topDealsPath);
    revalidatePath("/categories");
    revalidatePath(`/categories/${id}`);
    return { category: result.data };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Category request failed." };
  }
}

export async function saveHeaderCategories(limit: number | null, categoryIds: string[]): Promise<{
  settings?: { limit: number | null; categoryIds: string[] }; error?: string;
}> {
  try {
    const result = await requestBackend<{ data: { limit: number | null; categoryIds: string[] } }>(
      "categories/header-settings", { method: "PUT", admin: true, body: { limit, categoryIds } },
    );
    revalidatePath("/", "layout");
    return { settings: result.data };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save header categories." };
  }
}
