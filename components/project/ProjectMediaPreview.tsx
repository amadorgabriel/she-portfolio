"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import MuxPlayer from "@mux/mux-player-react/lazy";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { urlFor } from "@/sanity/client";
import type {
  GalleryMedia,
  SanityGalleryImage,
  SanityGalleryVideo,
} from "@/types/sanity";
import { cn } from "@/lib/utils";

interface ProjectMediaPreviewProps {
  items: GalleryMedia[];
  projectTitle: string;
  selectedIndex: number;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

function isGalleryImage(item: GalleryMedia): item is SanityGalleryImage {
  return item._type === "image";
}

function isGalleryVideo(item: GalleryMedia): item is SanityGalleryVideo {
  return item._type === "galleryVideo";
}

export function getImageAspectRatio(image: SanityGalleryImage): number {
  const dims = image.asset?.metadata?.dimensions;
  if (dims?.aspectRatio && dims.aspectRatio > 0) return dims.aspectRatio;
  if (dims?.width && dims?.height && dims.height > 0) {
    return dims.width / dims.height;
  }
  if (image.asset?.width && image.asset?.height && image.asset.height > 0) {
    return image.asset.width / image.asset.height;
  }
  return 4 / 5;
}

function thumbUrl(image: SanityGalleryImage): string {
  return urlFor(image).width(800).format("webp").url();
}

function hiResUrl(image: SanityGalleryImage): string {
  return urlFor(image).width(1400).format("webp").url();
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

/** Poster do player: override editorial (Sanity) vence; senão, thumbnail Mux. */
function playerPosterUrl(video: SanityGalleryVideo): string | undefined {
  const poster = posterAsImage(video);
  if (poster) return urlFor(poster).width(1600).format("jpg").url();
  const playbackId = videoPlaybackId(video);
  return playbackId ? muxThumbnailUrl(playbackId, video.video?.asset?.thumbTime) : undefined;
}

/** `aspect_ratio` da Mux vem como "16:9"; converte para número. */
function parseMuxAspectRatio(ratio?: string): number | undefined {
  if (!ratio) return undefined;
  const [w, h] = ratio.split(":").map(Number);
  return w > 0 && h > 0 ? w / h : undefined;
}

function mediaKey(item: GalleryMedia, index: number): string {
  return item._key || `${item._type}-${index}`;
}

function GalleryVideoPlayer({ video, title }: { video: SanityGalleryVideo; title: string }) {
  const playbackId = videoPlaybackId(video);
  if (!playbackId) return null;
  const poster = playerPosterUrl(video);
  const aspectRatio = parseMuxAspectRatio(video.video?.asset?.data?.aspect_ratio);
  return (
    <MuxPlayer
      playbackId={playbackId}
      poster={poster}
      placeholder={poster}
      playsInline
      metadata={{
        video_id: video.video?.asset?.assetId,
        video_title: title,
      }}
      style={{
        width: "100%",
        maxHeight: "75vh",
        aspectRatio: aspectRatio ? String(aspectRatio) : undefined,
      }}
    />
  );
}

export function ProjectMediaPreview({
  items,
  projectTitle,
  selectedIndex,
  onClose,
  onPrevious,
  onNext,
}: ProjectMediaPreviewProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [hiResLoaded, setHiResLoaded] = useState(false);
  const selected = items[selectedIndex];

  useEffect(() => {
    dialogRef.current?.focus();
  }, [selectedIndex]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Eventos vindos do <mux-player> (hotkeys de seek/play) ficam no player;
    // sem este guard, uma seta faria seek no vídeo e trocaria de mídia no lightbox.
    if (e.target instanceof HTMLElement && e.target.closest("mux-player")) return;
    if (e.key === "ArrowLeft") onPrevious();
    if (e.key === "ArrowRight") onNext();
    if (e.key === "Escape") onClose();
  };

  if (!selected) return null;

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-ink)]/90 p-4"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="dialog"
      aria-modal="true"
      aria-label={`Galeria — ${projectTitle}`}
    >
      <div
        className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between text-[var(--color-bg)]">
          <span className="text-sm tracking-wide">
            {projectTitle} — {selectedIndex + 1} / {items.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 opacity-80 hover:opacity-100"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative flex items-center justify-center bg-black">
          {items.length > 1 && (
            <button
              type="button"
              onClick={onPrevious}
              className="absolute left-2 z-20 p-2 text-[var(--color-bg)] opacity-80 hover:opacity-100"
              aria-label="Mídia anterior"
            >
              <ChevronLeft className="h-7 w-7" />
            </button>
          )}

          {isGalleryImage(selected) ? (
            <div
              className="relative max-h-[75vh] max-w-full"
              style={{
                aspectRatio: String(getImageAspectRatio(selected)),
                // Largura limitada pelo painel e pelo teto de 75vh, para o
                // box manter o aspect real sem faixas nem transbordo.
                width: `min(100%, calc(75vh * ${getImageAspectRatio(selected)}))`,
              }}
            >
              <Image
                src={thumbUrl(selected)}
                alt=""
                fill
                sizes="(max-width: 1024px) 100vw, 1024px"
                aria-hidden
                className={cn(
                  "object-contain blur-sm scale-105 transition-opacity duration-300",
                  hiResLoaded ? "opacity-0" : "opacity-100"
                )}
              />
              <Image
                key={mediaKey(selected, selectedIndex)}
                src={hiResUrl(selected)}
                alt={
                  selected.alt || `${projectTitle} — mídia ${selectedIndex + 1}`
                }
                fill
                sizes="(max-width: 1024px) 100vw, 1024px"
                className={cn(
                  "object-contain transition-opacity duration-300",
                  hiResLoaded ? "opacity-100" : "opacity-0"
                )}
                priority
                onLoad={() => setHiResLoaded(true)}
              />
            </div>
          ) : isGalleryVideo(selected) && videoPlaybackId(selected) ? (
            <div className="relative flex max-h-[75vh] w-full items-center justify-center">
              <GalleryVideoPlayer
                key={mediaKey(selected, selectedIndex)}
                video={selected}
                title={
                  selected.alt || `${projectTitle} — vídeo ${selectedIndex + 1}`
                }
              />
            </div>
          ) : (
            <p className="p-8 text-sm text-[var(--color-bg)]/80">
              Mídia indisponível
            </p>
          )}

          {items.length > 1 && (
            <button
              type="button"
              onClick={onNext}
              className="absolute right-2 z-20 p-2 text-[var(--color-bg)] opacity-80 hover:opacity-100"
              aria-label="Próxima mídia"
            >
              <ChevronRight className="h-7 w-7" />
            </button>
          )}
        </div>

        {selected.caption && (
          <p className="mt-3 text-center text-sm text-[var(--color-bg)]/80">
            {selected.caption}
          </p>
        )}
      </div>
    </div>
  );
}
