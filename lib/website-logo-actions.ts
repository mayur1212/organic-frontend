"use server";

import { revalidatePath } from "next/cache";
import { requestBackend } from "./backend-api";

type LogoOperation = { type: "load" } | { type: "save"; image: string } | { type: "delete" };

export async function manageWebsiteLogo(operation: LogoOperation): Promise<{ image: string | null } | { error: string }> {
  try {
    const { data } = await requestBackend<{ data: string | null }>("website-logo", {
      admin: true,
      method: operation.type === "save" ? "PUT" : operation.type === "delete" ? "DELETE" : "GET",
      body: operation.type === "save" ? { image: operation.image } : undefined,
    });
    if (operation.type !== "load") revalidatePath("/", "layout");
    return { image: data };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not manage the website logo." };
  }
}
