import type { ReactNode } from "react";
import { BackendUnavailable } from "@/lib/backend-fetch";
import { RetryButton } from "./retry-button";

export async function BackendPage({ load }: { load: () => Promise<ReactNode> }) {
  try {
    return await load();
  } catch (error) {
    if (!(error instanceof BackendUnavailable)) throw error;
    return <div className="container section">
      <section className="panel stack max-w-lg" aria-labelledby="store-unavailable-heading">
        <h2 id="store-unavailable-heading">Service temporarily unavailable</h2>
        <p role="status">We couldn’t load this page. Please try again.</p>
        <div><RetryButton /></div>
      </section>
    </div>;
  }
}
