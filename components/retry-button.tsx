"use client";

export function RetryButton() {
  return <button className="primary" type="button" onClick={() => window.location.reload()}>Try again</button>;
}
