import type { UploadImageNodeData } from '../domain/canvasNodes';

export interface FileDropItem {
  kind: string;
  type: string;
  getAsFile: () => File | null;
}

export interface FileDropPayload {
  files?: Iterable<File> | ArrayLike<File> | null;
  items?: Iterable<FileDropItem> | ArrayLike<FileDropItem> | null;
  types?: Iterable<string> | ArrayLike<string> | null;
}

const IMAGE_FILE_EXTENSION_REGEX = /\.(png|jpe?g|webp|gif|bmp|tiff?|avif|svg)$/i;

function isLikelyImageFile(file: File | null | undefined): file is File {
  if (!(file instanceof File)) {
    return false;
  }

  if (file.type.startsWith('image/')) {
    return true;
  }

  return IMAGE_FILE_EXTENSION_REGEX.test(file.name);
}

function isLikelyImageItem(item: FileDropItem): boolean {
  if (item.type.startsWith('image/')) {
    return true;
  }

  const file = item.getAsFile();
  return isLikelyImageFile(file);
}

export function canAcceptExternalFileDrop(payload: FileDropPayload): boolean {
  const types = Array.from(payload.types ?? []);
  if (types.includes('Files')) {
    return true;
  }

  const directFiles = Array.from(payload.files ?? []);
  if (directFiles.length > 0) {
    return true;
  }

  return Array.from(payload.items ?? []).some((item) => item.kind === 'file');
}

export function buildOptimisticDroppedImageNodeData(
  file: Pick<File, 'name'>,
  objectUrl: string
): Partial<UploadImageNodeData> {
  return {
    imageUrl: objectUrl,
    previewImageUrl: objectUrl,
    aspectRatio: '1:1',
    sourceFileName: file.name,
  };
}

export function resolveDroppedImageNodePosition(
  basePosition: { x: number; y: number },
  index: number
): { x: number; y: number } {
  return {
    x: basePosition.x + index * 28,
    y: basePosition.y + index * 24,
  };
}

export function extractDroppedImageFiles(payload: FileDropPayload): File[] {
  const directFiles = Array.from(payload.files ?? []);
  const directImageFiles = directFiles.filter(isLikelyImageFile);
  if (directImageFiles.length > 0) {
    return directImageFiles;
  }

  return Array.from(payload.items ?? [])
    .filter((item) => item.kind === 'file' && isLikelyImageItem(item))
    .map((item) => item.getAsFile())
    .filter(isLikelyImageFile);
}
