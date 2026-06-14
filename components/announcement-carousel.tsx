"use client";
import { useEffect, useState } from "react";

interface Props {
  images: string[];
  captions?: string[];
  alt?: string;
  onImageClick?: (url: string, caption: string) => void;
}

export function AnnouncementCarousel({ images, captions = [], alt = "", onImageClick }: Props) {
  const [index, setIndex] = useState(0);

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

  return (
    <div>
      <div
        className={`relative overflow-hidden rounded-lg ${onImageClick ? "cursor-zoom-in" : ""}`}
        onClick={() => onImageClick?.(images[safeIndex], caption)}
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
          <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5 z-10">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={e => { e.stopPropagation(); setIndex(i); }}
                className={`w-2 h-2 rounded-full transition-colors ${i === safeIndex ? "bg-white" : "bg-white/50 hover:bg-white/80"}`}
                aria-label={`第 ${i + 1} 張圖片`}
              />
            ))}
          </div>
        )}
      </div>
      {caption && <p className="text-xs text-gray-400 mt-1 text-center">{caption}</p>}
    </div>
  );
}
