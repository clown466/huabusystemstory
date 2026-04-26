import {
  isArticleNode,
  isDirectorOrchestratorNode,
  isMetaPromptNode,
  isStoryboardPlanNode,
  isTableEditorNode,
  isSequenceOrchestratorNode,
  type CanvasEdge,
  type CanvasNode,
} from '../domain/canvasNodes';
import type { GraphTextResolver } from './ports';

export class DefaultGraphTextResolver implements GraphTextResolver {
  collectInputTexts(nodeId: string, nodes: CanvasNode[], edges: CanvasEdge[]): string[] {
    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    const sourceNodeIds = edges
      .filter((edge) => edge.target === nodeId)
      .map((edge) => edge.source);

    return sourceNodeIds
      .map((sourceId) => nodeById.get(sourceId))
      .flatMap((node) => this.extractTexts(node));
  }

  private extractTexts(node: CanvasNode | undefined): string[] {
    if (!node) {
      return [];
    }

    if (isArticleNode(node)) {
      const content = typeof node.data.content === 'string' ? node.data.content.trim() : '';
      return content ? [content] : [];
    }

    if (isStoryboardPlanNode(node)) {
      const result = typeof node.data.result === 'string' ? node.data.result.trim() : '';
      return result ? [result] : [];
    }

    if (isMetaPromptNode(node)) {
      const results = node.data.results;
      if (results) {
        const mode = node.data.mode ?? 'generate';
        const result = typeof results[mode] === 'string' ? results[mode].trim() : '';
        return result ? [result] : [];
      }
      return [];
    }

    if (isDirectorOrchestratorNode(node)) {
      const result = node.data.result;
      if (typeof result === 'string' && result.trim()) {
        return [result.trim()];
      }
      return [];
    }

    if (isTableEditorNode(node)) {
      const text = node.data.text;
      if (typeof text === 'string' && text.trim()) {
        return [text.trim()];
      }
      return [];
    }

    if (isSequenceOrchestratorNode(node)) {
      const result = node.data.result;
      if (typeof result === 'string' && result.trim()) {
        return [result.trim()];
      }
      return [];
    }

    return [];
  }
}
