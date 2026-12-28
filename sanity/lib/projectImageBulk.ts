const HEIC_NAME = /\.(heic|heif)$/i;

export type BulkImageFileResult =
  | { accepted: true }
  | { accepted: false; reason: "not-image" };

/** Aceita MIME image/* e, com MIME vazio, nomes .heic / .heif. */
export function classifyBulkImageFile(file: {
  type: string;
  name: string;
}): BulkImageFileResult {
  if (file.type.startsWith("image/")) {
    return { accepted: true };
  }
  if (file.type === "" && HEIC_NAME.test(file.name)) {
    return { accepted: true };
  }
  return { accepted: false, reason: "not-image" };
}

export function createProjectImageBlock(assetId: string) {
  return {
    _type: "projectImage" as const,
    _key: createArrayKey(),
    image: {
      _type: "image" as const,
      asset: {
        _type: "reference" as const,
        _ref: assetId,
      },
    },
  };
}

function createArrayKey() {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}
