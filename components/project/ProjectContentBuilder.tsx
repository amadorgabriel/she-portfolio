"use client";

import { useState } from "react";
import type {
  ProjectContentBlock,
  ProjectImageBlock,
  SanityGalleryImage,
} from "@/types/sanity";
import { ProjectGallery } from "@/components/ProjectGallery";
import { RichText } from "@/components/RichText";
import {
  ProjectBodyImage,
  hasProjectImageAsset,
} from "@/components/project/ProjectBodyImage";
import { ProjectBodyVideo } from "@/components/project/ProjectBodyVideo";
import { ProjectMediaPreview } from "@/components/project/ProjectMediaPreview";
import { cn } from "@/lib/utils";

interface ProjectContentBuilderProps {
  blocks: ProjectContentBlock[];
  projectTitle: string;
  className?: string;
}

function isProjectImageBlock(
  block: ProjectContentBlock
): block is ProjectImageBlock {
  return block._type === "projectImage";
}

function toPreviewImage(block: ProjectImageBlock): SanityGalleryImage {
  return {
    ...block.image,
    _type: "image",
    _key: block._key,
    alt: block.alt,
    caption: block.caption,
    asset: block.image.asset as SanityGalleryImage["asset"],
  };
}

export function ProjectContentBuilder({
  blocks,
  projectTitle,
  className,
}: ProjectContentBuilderProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (!blocks.length) return null;

  const previewItems = blocks
    .filter(isProjectImageBlock)
    .filter((block) => hasProjectImageAsset(block.image))
    .map(toPreviewImage);

  const previewIndexByKey = new Map(
    previewItems.map((item, index) => [item._key, index])
  );

  const openAt = (index: number) => {
    setSelectedIndex(index);
  };

  const handlePrevious = () => {
    if (selectedIndex !== null) {
      setSelectedIndex(
        selectedIndex === 0 ? previewItems.length - 1 : selectedIndex - 1
      );
    }
  };

  const handleNext = () => {
    if (selectedIndex !== null) {
      setSelectedIndex(
        selectedIndex === previewItems.length - 1 ? 0 : selectedIndex + 1
      );
    }
  };

  return (
    <div className={cn("space-y-0", className)}>
      {blocks.map((block) => {
        switch (block._type) {
          case "projectText":
            return (
              <div key={block._key} className="mx-auto mb-12 max-w-2xl">
                <RichText value={block.body} />
              </div>
            );
          case "projectImage": {
            const previewIndex = previewIndexByKey.get(block._key);
            return (
              <ProjectBodyImage
                key={block._key}
                image={block.image}
                alt={block.alt}
                caption={block.caption}
                onOpen={
                  previewIndex !== undefined
                    ? () => openAt(previewIndex)
                    : undefined
                }
              />
            );
          }
          case "projectVideo":
            return (
              <ProjectBodyVideo
                key={block._key}
                video={block.video}
                alt={block.alt}
                caption={block.caption}
                poster={block.poster}
                title={block.alt || projectTitle}
              />
            );
          case "projectGallery":
            return (
              <ProjectGallery
                key={block._key}
                items={block.items}
                projectTitle={projectTitle}
                className="mb-12"
              />
            );
          default:
            return null;
        }
      })}

      {selectedIndex !== null && previewItems.length > 0 && (
        <ProjectMediaPreview
          key={selectedIndex}
          items={previewItems}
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
