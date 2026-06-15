"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  images: string[];
  captions?: string[];
  alt?: string;
  onImageClick?: (url: string, caption: string) => void;
}

export function AnnouncementCarousel({ images, captions = [], alt = "", onImageClick }: Props) {
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (images.length <= 1) return;
    const timer = setInterval(() => {
      setIndex(prev => (prev + 1) % images.length);
    }, 12000);
    return () => clearInterval(timer);
  }, [images.length]);

  if (images.length === 0) return null;
  const safeIndex = index % images.length;
  const caption = captions[safeIndex] || "";
  const go = (dir: 1 | -1) => setIndex(i => (i + dir + images.length) % images.length);

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 40) return;
    go(dx < 0 ? 1 : -1);
  }

  return (
    <div>
      <div
        className={`relative overflow-hidden rounded-lg ${onImageClick ? "cursor-zoom-in" : ""}`}
        onClick={() => onImageClick?.(images[safeIndex], caption)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {images.map((url, i) => (
          <img
            key={url}
            src={url}
            alt={i === safeIndex ? (caption || alt) : ""}
            className={`w-full object-cover transition-opacity duration-[3000ms] ease-in-out ${
              i === safeIndex ? "opacity-100" : "opacity-0"
            } ${i === 0 ? "relative" : "absolute inset-0 h-full"}`}
          />
        ))}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={e => { e.stopPropagation(); go(-1); }}
              className="absolute left-1 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition-colors"
              aria-label="上一張"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={e => { e.stopPropagation(); go(1); }}
              className="absolute right-1 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition-colors"
              aria-label="下一張"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
      {caption && <p className="text-xs text-gray-400 mt-1 text-center">{caption}</p>}
    </div>
  );
}
