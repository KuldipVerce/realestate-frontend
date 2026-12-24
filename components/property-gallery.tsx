"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Images, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

type PropertyGalleryProps = {
  images: string[];
  imageAlt: string;
  propertyTitle: string;
};

export default function PropertyGallery({
  images,
  imageAlt,
  propertyTitle,
}: PropertyGalleryProps) {
  const photos = images.filter(Boolean);
  const mobileGalleryRef = useRef<HTMLDivElement>(null);
  const [mobileIndex, setMobileIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIndex === null) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLightboxIndex(null);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setLightboxIndex(
          (index) => (index === null ? 0 : (index - 1 + photos.length) % photos.length),
        );
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setLightboxIndex(
          (index) => (index === null ? 0 : (index + 1) % photos.length),
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, photos.length]);

  function showAllPhotos(index = 0) {
    setLightboxIndex(index);
  }

  function renderTile(index: number, className = "") {
    const photo = photos[index];
    if (!photo) {
      return null;
    }

    return (
      <button
        key={`${photo}-${index}`}
        type="button"
        onClick={() => showAllPhotos(index)}
        aria-label={`View photo ${index + 1} of ${photos.length}`}
        className={`group relative block min-h-0 min-w-0 overflow-hidden bg-[#e8ede8] ${className}`}
      >
        <Image
          src={photo}
          alt={index === 0 ? imageAlt : `${propertyTitle}, photo ${index + 1}`}
          fill
          unoptimized
          sizes="(max-width: 640px) 100vw, 55vw"
          className="object-cover transition duration-300 group-hover:scale-[1.025]"
        />
      </button>
    );
  }

  if (photos.length === 0) {
    return null;
  }

  return (
    <>
      <section aria-label="Property photos" className="overflow-hidden">
        <div
          ref={mobileGalleryRef}
          onScroll={(event) => {
            const element = event.currentTarget;
            const nextIndex = Math.round(
              element.scrollLeft / element.clientWidth,
            );
            setMobileIndex(Math.min(photos.length - 1, Math.max(0, nextIndex)));
          }}
          className="relative flex snap-x snap-mandatory overflow-x-auto rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:hidden"
        >
          {photos.map((photo, index) => (
            <button
              key={`${photo}-${index}`}
              type="button"
              onClick={() => showAllPhotos(index)}
              aria-label={`View photo ${index + 1} of ${photos.length}`}
              className="relative aspect-[4/3] min-w-full shrink-0 snap-center overflow-hidden bg-[#e8ede8]"
            >
              <Image
                src={photo}
                alt={
                  index === 0
                    ? imageAlt
                    : `${propertyTitle}, photo ${index + 1}`
                }
                fill
                unoptimized
                sizes="100vw"
                className="object-cover"
              />
            </button>
          ))}
          <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-[#1d2925]/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
            {mobileIndex + 1} / {photos.length}
          </span>
        </div>

        <div
          className={`relative hidden h-[360px] gap-3 overflow-hidden rounded-2xl sm:grid lg:h-[500px] ${
            photos.length === 1
              ? "grid-cols-1"
              : photos.length === 2
                ? "grid-cols-2"
                : "grid-cols-[1.35fr_1fr]"
          }`}
        >
          {renderTile(0, "rounded-l-2xl")}

          {photos.length === 2 && (
            <div className="grid min-h-0 grid-cols-1">{renderTile(1, "rounded-r-2xl")}</div>
          )}

          {photos.length === 3 && (
            <div className="grid min-h-0 grid-rows-2 gap-3">
              {renderTile(1, "rounded-tr-2xl")}
              {renderTile(2, "rounded-br-2xl")}
            </div>
          )}

          {photos.length === 4 && (
            <div className="grid min-h-0 grid-rows-2 gap-3">
              {renderTile(1, "rounded-tr-2xl")}
              <div className="grid min-h-0 grid-cols-2 gap-3">
                {renderTile(2)}
                {renderTile(3, "rounded-br-2xl")}
              </div>
            </div>
          )}

          {photos.length >= 5 && (
            <div className="grid min-h-0 grid-cols-2 grid-rows-2 gap-3">
              {renderTile(1)}
              {renderTile(2, "rounded-tr-2xl")}
              {renderTile(3)}
              <button
                type="button"
                onClick={() => showAllPhotos(4)}
                aria-label={`Show ${photos.length - 4} more photos`}
                className="relative flex min-h-0 flex-col items-center justify-center gap-2 overflow-hidden rounded-br-2xl bg-[#193d32]/90 text-white transition hover:bg-[#193d32]"
              >
                <Images size={25} />
                <span className="text-xl font-semibold">
                  +{photos.length - 4}
                </span>
                <span className="text-xs font-medium">
                  {photos.length - 4 === 1 ? "photo" : "photos"}
                </span>
              </button>
            </div>
          )}

          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => showAllPhotos()}
              className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-lg bg-white/95 px-3.5 py-2.5 text-xs font-semibold text-[#1d2925] shadow-sm transition hover:bg-white"
            >
              <Images size={15} />
              Show all photos
            </button>
          )}
        </div>
        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => showAllPhotos()}
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#dce6de] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5] sm:hidden"
          >
            <Images size={15} />
            Show all photos
          </button>
        )}
      </section>

      <Dialog
        open={lightboxIndex !== null}
        onOpenChange={(open) => {
          if (!open) setLightboxIndex(null);
        }}
      >
        {lightboxIndex !== null && (
          <DialogContent
            aria-describedby={undefined}
            className="!fixed !inset-0 !left-0 !top-0 !z-[71] !h-full !max-h-none !w-full !max-w-none !translate-x-0 !translate-y-0 !overflow-hidden !rounded-none !border-0 !bg-[#0a1a13]/95 !p-0 !text-white !shadow-none"
            overlayClassName="!z-[70] !bg-[#0a1a13]/95 !backdrop-blur-sm"
          >
          <div className="flex h-full flex-col">
          <DialogTitle className="sr-only">
            {propertyTitle} photo gallery
          </DialogTitle>
          <div className="flex h-14 shrink-0 items-center justify-between px-4 sm:px-7">
            <p className="truncate pr-4 text-sm font-medium">
              {propertyTitle}
              <span className="ml-3 text-white/65">
                {lightboxIndex + 1} / {photos.length}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close photo gallery"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/10"
            >
              <X size={22} />
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-14 pb-4">
            <Image
              src={photos[lightboxIndex] ?? photos[0]}
              alt={
                lightboxIndex === 0
                  ? imageAlt
                  : `${propertyTitle}, photo ${lightboxIndex + 1}`
              }
              fill
              unoptimized
              sizes="100vw"
              className="object-contain"
            />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + photos.length) % photos.length,
                    )
                  }
                  aria-label="Previous photo"
                  className="absolute left-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25 sm:left-6 sm:h-12 sm:w-12"
                >
                  <ArrowLeft size={22} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % photos.length)
                  }
                  aria-label="Next photo"
                  className="absolute right-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25 sm:right-6 sm:h-12 sm:w-12"
                >
                  <ArrowRight size={22} />
                </button>
              </>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex shrink-0 justify-start gap-2 overflow-x-auto px-4 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:justify-center">
              {photos.map((photo, index) => (
                <button
                  key={`${photo}-${index}`}
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  aria-label={`Go to photo ${index + 1}`}
                  aria-current={lightboxIndex === index}
                  className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-md border-2 transition ${
                    lightboxIndex === index
                      ? "border-white"
                      : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={photo}
                    alt=""
                    fill
                    unoptimized
                    sizes="80px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
          </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
