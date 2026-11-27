"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";

const tabs = [
  { id: "highlights", label: "Product Highlights" },
  { id: "specifications", label: "Specifications" },
] as const;

export function ProductFacts({ highlights, specifications }: {
  highlights: string[];
  specifications: { label: string; value: ReactNode }[];
}) {
  const [selected, setSelected] = useState(0);

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : 1 - selected;
    setSelected(next);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  }

  return <section aria-label="Product details"
    className="grid items-start gap-5 rounded-[1.4rem] bg-[#E5F4E5] p-[clamp(1rem,3vw,2.5rem)] md:grid-cols-[minmax(11rem,1fr)_minmax(0,3.5fr)] md:gap-8">
    <div role="tablist" aria-label="Product information" onKeyDown={navigate} className="grid grid-cols-2 gap-2 md:grid-cols-1">
      {tabs.map(({ id, label }, index) => <button key={id} id={`product-tab-${id}`} type="button" role="tab"
        aria-selected={selected === index} aria-controls={`product-panel-${id}`} tabIndex={selected === index ? 0 : -1}
        className="min-h-11 rounded-lg border border-transparent px-3 py-2 text-sm font-bold text-(--dark-green) hover:border-[#adcbb1] aria-selected:bg-(--dark-green) aria-selected:text-white md:text-left"
        onClick={() => setSelected(index)}>{label}</button>)}
    </div>
    <div className="min-w-0 md:border-l md:border-[#bbd5be] md:pl-7">
      {tabs.map(({ id, label }, index) => <div key={id} id={`product-panel-${id}`} role="tabpanel" aria-labelledby={`product-tab-${id}`}
        tabIndex={0} hidden={selected !== index}>
        <h2 className="mb-4 text-[clamp(1.3rem,2.1vw,2.15rem)] leading-tight font-extrabold tracking-tight">{label}</h2>
        {id === "highlights" ? <ul className="m-0 grid list-none gap-4 p-0 lg:grid-cols-2">
          {highlights.map((highlight) => <li key={highlight} className="flex items-start gap-3 wrap-anywhere">
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#cce5d0] text-sm text-(--dark-green)">✦</span>
            {highlight}
          </li>)}
        </ul> : <dl className="m-0 grid gap-x-5 sm:grid-cols-2">
          {specifications.map(({ label, value }) => <div key={label} className="border-b border-[#bbd5be] py-2 wrap-anywhere">
            <dt className="text-sm text-(--muted)">{label}</dt>
            <dd className="m-0 font-semibold [&_a:hover]:underline">{value}</dd>
          </div>)}
        </dl>}
      </div>)}
    </div>
  </section>;
}
