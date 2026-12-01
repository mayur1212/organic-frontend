"use server";

import { revalidatePath } from "next/cache";
import { requestBackend } from "./backend-api";
import { homepageSectionLabels, topDealsPath, type HomepageProductEditor, type HomepageProductSelection, type HomepageSectionId } from "./homepage-products";

export async function loadHomepageProducts(): Promise<{ editor: HomepageProductEditor } | { error: string }> {
  try {
    const { data } = await requestBackend<{ data: HomepageProductEditor }>("homepage-products", { admin: true });
    return { editor: data };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not load homepage products." };
  }
}

export async function saveHomepageProducts(section: HomepageSectionId, selection: HomepageProductSelection):
  Promise<{ selection: HomepageProductSelection } | { error: string }> {
  if (!Object.hasOwn(homepageSectionLabels, section)) return { error: "Unknown homepage section." };
  try {
    const { data } = await requestBackend<{ data: HomepageProductSelection }>(`homepage-products/${section}`, {
      admin: true, method: "PUT", body: selection,
    });
    revalidatePath("/");
    if (section === "top-deals") revalidatePath(topDealsPath);
    return { selection: data };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save homepage products." };
  }
}
