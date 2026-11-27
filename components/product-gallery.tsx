"use client";

import Image from "next/image";
import { useState } from "react";

const thumbnailsPerPage = 6;

export function ProductGallery({ name, images }: { name: string; images: string[] }) {
  const [selected, setSelected] = useState(0);
  const [page, setPage] = useState(0);
  const imageIndex = selected < images.length ? selected : 0;
  const lastStart = Math.max(0, images.length - thumbnailsPerPage);
  const lastPage = Math.ceil(lastStart / thumbnailsPerPage);
  const currentPage = Math.min(page, lastPage);
  const firstVisible = Math.min(currentPage * thumbnailsPerPage, lastStart);
  const visibleImages = images.slice(firstVisible, firstVisible + thumbnailsPerPage);
  const arrowClass = "grid size-7 shrink-0 place-items-center rounded-full border border-(--line) bg-white text-lg text-(--dark-green) shadow-sm enabled:hover:border-(--dark-green) sm:size-8";

  return <div className="min-w-0 md:max-lg:max-w-[36rem]">
    <div className="grid aspect-square min-h-[17rem] rounded-[1.4rem] border border-(--line) bg-white p-[clamp(1.25rem,3.5vw,3.5rem)] shadow-sm">
      <div className="relative">
        <Image src={images[imageIndex]} alt={`${name}, photo ${imageIndex + 1} of ${images.length}`}
          fill unoptimized loading="eager" className="object-contain" />
      </div>
    </div>
    <div role="group" aria-label="Product photos" className="mt-4 flex items-center gap-1.5 sm:gap-2">
      {lastPage > 0 && <button type="button" aria-label="Previous photos" className={arrowClass}
        disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>‹</button>}
      <div className="grid min-w-0 flex-1 grid-cols-6 gap-1.5 sm:gap-2">
        {visibleImages.map((url, offset) => {
          const index = firstVisible + offset;
          return <button key={index} type="button" aria-label={`Show photo ${index + 1} of ${images.length}`}
            aria-pressed={imageIndex === index} onClick={() => setSelected(index)}
            className="relative aspect-square min-w-0 rounded-[clamp(.5rem,1vw,.85rem)] border border-(--line) bg-white aria-pressed:border-2 aria-pressed:border-(--ink)">
            <Image src={url} alt="" fill unoptimized className="rounded-[inherit] object-contain p-1 sm:p-1.5" />
          </button>;
        })}
      </div>
      {lastPage > 0 && <button type="button" aria-label="Next photos" className={arrowClass}
        disabled={currentPage === lastPage} onClick={() => setPage(currentPage + 1)}>›</button>}
    </div>
  </div>;
}
