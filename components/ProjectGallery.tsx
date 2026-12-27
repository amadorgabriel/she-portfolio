"use client";

import { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { urlFor } from "@/sanity/client";
import type {
  GalleryMedia,
  SanityGalleryImage,
  SanityGalleryVideo,
} from "@/types/sanity";
import { cn } from "@/lib/utils";
import { IMAGE_BLUR_DATA_URL } from "@/lib/image-blur";
import {
  ProjectMediaPreview,
  getImageAspectRatio,
} from "@/components/project/ProjectMediaPreview";

const GRID_SIZES = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw";

interface ProjectGalleryProps {
  items: GalleryMedia[];
  projectTitle: string;
  className?: string;
}

function isGalleryImage(item: GalleryMedia): item is SanityGalleryImage {
  return item._type === "image";
}

/** `aspect_ratio` da Mux vem como "16:9"; converte para número. */
function parseMuxAspectRatio(ratio?: string): number | undefined {
  if (!ratio) return undefined;
  const [w, h] = ratio.split(":").map(Number);
  return w > 0 && h > 0 ? w / h : undefined;
}

function getMediaAspectRatio(item: GalleryMedia): number {
  if (isGalleryImage(item)) return getImageAspectRatio(item);
  if (item.poster) return getImageAspectRatio({ ...item.poster, alt: item.alt, _type: "image" });
  return parseMuxAspectRatio(item.video?.asset?.data?.aspect_ratio) ?? 16 / 9;
}

function thumbUrl(image: SanityGalleryImage): string {
  return urlFor(image).width(800).format("webp").url();
}

function videoPlaybackId(video: SanityGalleryVideo): string | undefined {
  return video.video?.asset?.playbackId;
}

function muxThumbnailUrl(playbackId: string, thumbTime?: number): string {
  const url = `https://image.mux.com/${playbackId}/thumbnail.jpg`;
  return thumbTime != null ? `${url}?time=${thumbTime}` : url;
}

function posterAsImage(video: SanityGalleryVideo): SanityGalleryImage | undefined {
  if (!video.poster) return undefined;
  return { ...video.poster, _type: "image", alt: video.alt };
}

function mediaKey(item: GalleryMedia, index: number): string {
  return item._key || `${item._type}-${index}`;
}

function GridVideoThumb({ video, title }: { video: SanityGalleryVideo; title: string }) {
  const poster = posterAsImage(video);
  if (poster) {
    return (
      <Image
        src={thumbUrl(poster)}
        alt={title}
        fill
        sizes={GRID_SIZES}
        className="object-contain transition-opacity duration-300 group-hover:opacity-80"
        placeholder="blur"
        blurDataURL={IMAGE_BLUR_DATA_URL}
      />
    );
  }
  const playbackId = videoPlaybackId(video);
  if (playbackId) {
    return (
      <Image
        src={muxThumbnailUrl(playbackId, video.video?.asset?.thumbTime)}
        alt={title}
        fill
        sizes={GRID_SIZES}
        className="object-contain transition-opacity duration-300 group-hover:opacity-80"
        placeholder="blur"
        blurDataURL={IMAGE_BLUR_DATA_URL}
      />
    );
  }
  return <span className="absolute inset-0 bg-[var(--color-ink)]/10" aria-hidden />;
}

export function ProjectGallery({ items, projectTitle, className }: ProjectGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (!items || items.length === 0) {
    return (
      <div
        className={cn(
          "flex items-center justify-center p-12 border border-dashed border-[var(--color-line)]",
          className
        )}
      >
        <p className="text-[var(--color-muted)]">Sem mídia na galeria</p>
      </div>
    );
  }

  const openAt = (index: number) => {
    setSelectedIndex(index);
  };

  const handlePrevious = () => {
    if (selectedIndex !== null) {
      setSelectedIndex(selectedIndex === 0 ? items.length - 1 : selectedIndex - 1);
    }
  };

  const handleNext = () => {
    if (selectedIndex !== null) {
      setSelectedIndex(selectedIndex === items.length - 1 ? 0 : selectedIndex + 1);
    }
  };

  const fewItems = items.length < 3;

  return (
    <div className={cn("space-y-4", className)}>
      <div
        className={cn(
          "gap-4",
          fewItems
            ? "flex flex-wrap justify-center"
            : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        )}
      >
        {items.map((item, index) => (
          <button
            key={mediaKey(item, index)}
            type="button"
            onClick={() => openAt(index)}
            className={cn(
              "group relative overflow-hidden bg-[var(--color-line)] text-left",
              fewItems &&
                "w-full sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]"
            )}
            style={{ aspectRatio: String(getMediaAspectRatio(item)) }}
          >
            {isGalleryImage(item) ? (
              <Image
                src={thumbUrl(item)}
                alt={item.alt || `${projectTitle} — mídia ${index + 1}`}
                fill
                sizes={GRID_SIZES}
                className="object-contain transition-opacity duration-300 group-hover:opacity-80"
                placeholder="blur"
                blurDataURL={IMAGE_BLUR_DATA_URL}
              />
            ) : (
              <>
                <GridVideoThumb
                  video={item}
                  title={item.alt || `${projectTitle} — vídeo ${index + 1}`}
                />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="rounded-full bg-[var(--color-bg)]/90 p-3 text-[var(--color-ink)] shadow-sm">
                    <Play className="h-6 w-6 fill-current" aria-hidden />
                  </span>
                </span>
                <span className="sr-only">
                  {item.alt || `${projectTitle} — vídeo ${index + 1}`}
                </span>
              </>
            )}
            {item.caption && (
              <span className="absolute bottom-0 inset-x-0 bg-[var(--color-bg)]/90 px-3 py-2 text-sm text-[var(--color-muted)] truncate">
                {item.caption}
              </span>
            )}
          </button>
        ))}
      </div>

      {selectedIndex !== null && (
        <ProjectMediaPreview
          key={selectedIndex}
          items={items}
          projectTitle={projectTitle}
          selectedIndex={selectedIndex}
          onClose={() => setSelectedIndex(null)}
          onPrevious={handlePrevious}
          onNext={handleNext}
        />
      )}
    </div>
  );
}
