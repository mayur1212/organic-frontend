import "server-only";
import { requestBackend } from "./backend-api";

export async function requestWebsiteContent<T>(path: string, options?: Parameters<typeof requestBackend>[1]): Promise<T> {
  const result = await requestBackend<{ data: T }>(`website-content${path}`, options);
  return result.data;
}
