import { describe, expect, it } from 'vitest';

import {
  buildOptimisticDroppedImageNodeData,
  canAcceptExternalFileDrop,
  extractDroppedImageFiles,
  resolveDroppedImageNodePosition,
  type FileDropItem,
} from './canvasFileDrop';

describe('extractDroppedImageFiles', () => {
  it('keeps all direct image files from the drop payload', () => {
    const imageA = new File(['a'], 'a.png', { type: 'image/png' });
    const textFile = new File(['b'], 'note.txt', { type: 'text/plain' });
    const imageB = new File(['c'], 'b.jpg', { type: 'image/jpeg' });

    expect(extractDroppedImageFiles({ files: [imageA, textFile, imageB] })).toEqual([imageA, imageB]);
  });

  it('falls back to image items when files are not present', () => {
    const image = new File(['a'], 'a.webp', { type: 'image/webp' });
    const items: FileDropItem[] = [
      {
        kind: 'string',
        type: 'text/plain',
        getAsFile: () => null,
      },
      {
        kind: 'file',
        type: 'image/webp',
        getAsFile: () => image,
      },
    ];

    expect(extractDroppedImageFiles({ items })).toEqual([image]);
  });

  it('accepts local image files even when mime type is empty', () => {
    const image = new File(['a'], 'cover.png', { type: '' });

    expect(extractDroppedImageFiles({ files: [image] })).toEqual([image]);
  });

  it('allows dragover when the browser only exposes Files in dataTransfer types', () => {
    expect(canAcceptExternalFileDrop({ types: ['Files'] })).toBe(true);
  });

  it('builds optimistic node data so dropped images can render immediately', () => {
    const image = new File(['a'], 'cover.png', { type: 'image/png' });

    expect(buildOptimisticDroppedImageNodeData(image, 'blob:test')).toEqual({
      imageUrl: 'blob:test',
      previewImageUrl: 'blob:test',
      aspectRatio: '1:1',
      sourceFileName: 'cover.png',
    });
  });

  it('spreads dropped image nodes with a predictable offset', () => {
    expect(resolveDroppedImageNodePosition({ x: 100, y: 200 }, 2)).toEqual({
      x: 156,
      y: 248,
    });
  });
});
