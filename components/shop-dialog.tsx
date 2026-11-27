"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function ShopDialog({ children, className, titleId, onDismiss }: { children: ReactNode; className: string; titleId: string; onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  return <dialog ref={dialog} className={className} aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); onDismiss(); }}
    onClick={(event) => { if (event.target === event.currentTarget) onDismiss(); }}>
    <div className="dialog-content">{children}</div>
  </dialog>;
}
