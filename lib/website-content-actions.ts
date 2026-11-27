"use server";

import { revalidatePath } from "next/cache";
import { requestWebsiteContent } from "./website-content-api";
import type { WebsiteEntry } from "./website-content";

type WebsiteOperation = { type: "list" } | { type: "save"; entry: WebsiteEntry } | { type: "delete"; id: string };

export async function manageWebsiteContent(operation: WebsiteOperation): Promise<{
  entries?: WebsiteEntry[];
  error?: string;
  saved?: boolean;
}> {
  let saved = false;
  try {
    if (operation.type === "save") {
      const { id, ...body } = operation.entry;
      if (id && !/^[\da-f-]{36}$/i.test(id)) return { error: "Invalid entry." };
      await requestWebsiteContent(id ? `/${id}` : "", { method: id ? "PUT" : "POST", body, admin: true });
      saved = true;
    } else if (operation.type === "delete") {
      if (!/^[\da-f-]{36}$/i.test(operation.id)) return { error: "Invalid entry." };
      await requestWebsiteContent(`/${operation.id}`, { method: "DELETE", admin: true });
      saved = true;
    } else if (operation.type !== "list") {
      return { error: "Invalid operation." };
    }

    if (saved) revalidatePath("/");
    const entries = await requestWebsiteContent<WebsiteEntry[]>("", { admin: true });
    return { entries, saved };
  } catch (error) {
    return {
      saved,
      error: saved
        ? "The change was saved. Reload the list to see the latest entries."
        : error instanceof Error ? error.message : "Website content request failed.",
    };
  }
}
