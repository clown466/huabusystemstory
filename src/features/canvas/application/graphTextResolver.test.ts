import { describe, expect, it } from 'vitest';

import { DefaultGraphTextResolver } from './graphTextResolver';
import { CANVAS_NODE_TYPES, type CanvasEdge, type CanvasNode } from '../domain/canvasNodes';

describe('DefaultGraphTextResolver', () => {
  it('collects only upstream article node content for the target node', () => {
    const nodes = [
      {
        id: 'article-1',
        type: CANVAS_NODE_TYPES.article,
        position: { x: 0, y: 0 },
        data: { content: '小说片段一' },
      },
      {
        id: 'annotation-1',
        type: CANVAS_NODE_TYPES.textAnnotation,
        position: { x: 0, y: 0 },
        data: { content: '普通注释' },
      },
      {
        id: 'image-1',
        type: CANVAS_NODE_TYPES.imageEdit,
        position: { x: 0, y: 0 },
        data: {
          imageUrl: null,
          previewImageUrl: null,
          aspectRatio: '1:1',
          prompt: '',
          model: 'test-model',
          size: '2K',
        },
      },
    ] satisfies CanvasNode[];
    const edges = [
      { id: 'e-1', source: 'article-1', target: 'image-1' },
      { id: 'e-2', source: 'annotation-1', target: 'image-1' },
    ] satisfies CanvasEdge[];

    const resolver = new DefaultGraphTextResolver();

    expect(resolver.collectInputTexts('image-1', nodes, edges)).toEqual(['小说片段一']);
  });

  it('collects storyboard planning results as upstream text', () => {
    const nodes = [
      {
        id: 'plan-1',
        type: CANVAS_NODE_TYPES.storyboardPlan,
        position: { x: 0, y: 0 },
        data: {
          model: 'chat/gemini-3-pro',
          prompt: '',
          result: '分镜01：夜雨中的巷口对峙',
          isGenerating: false,
        },
      },
      {
        id: 'image-1',
        type: CANVAS_NODE_TYPES.imageEdit,
        position: { x: 0, y: 0 },
        data: {
          imageUrl: null,
          previewImageUrl: null,
          aspectRatio: '1:1',
          prompt: '',
          model: 'test-model',
          size: '2K',
        },
      },
    ] satisfies CanvasNode[];
    const edges = [
      { id: 'e-1', source: 'plan-1', target: 'image-1' },
    ] satisfies CanvasEdge[];

    const resolver = new DefaultGraphTextResolver();

    expect(resolver.collectInputTexts('image-1', nodes, edges)).toEqual([
      '分镜01：夜雨中的巷口对峙',
    ]);
  });
});
