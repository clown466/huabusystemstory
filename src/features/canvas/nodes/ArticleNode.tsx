import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { CANVAS_NODE_TYPES, type ArticleNodeData } from '@/features/canvas/domain/canvasNodes';
import { resolveNodeDisplayName } from '@/features/canvas/domain/nodeDisplay';
import { NodeHeader, NODE_HEADER_FLOATING_POSITION_CLASS } from '@/features/canvas/ui/NodeHeader';
import { ALL_EDGES, NodeResizeHandle } from '@/features/canvas/ui/NodeResizeHandle';
import { useCanvasStore } from '@/stores/canvasStore';

type ArticleNodeProps = NodeProps & {
  id: string;
  data: ArticleNodeData;
  selected?: boolean;
};

const DEFAULT_WIDTH = 320;
const DEFAULT_HEIGHT = 220;
const MIN_WIDTH = 220;
const MIN_HEIGHT = 140;
const MAX_WIDTH = 1000;
const MAX_HEIGHT = 1000;

export const ArticleNode = memo(({ id, data, selected, width, height }: ArticleNodeProps) => {
  const { t } = useTranslation();
  const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);
  const updateNodeData = useCanvasStore((state) => state.updateNodeData);
  const content = typeof data.content === 'string' ? data.content : '';
  const resolvedTitle = resolveNodeDisplayName(CANVAS_NODE_TYPES.article, data);
  const resolvedWidth = Math.max(MIN_WIDTH, Math.round(width ?? DEFAULT_WIDTH));
  const resolvedHeight = Math.max(MIN_HEIGHT, Math.round(height ?? DEFAULT_HEIGHT));

  return (
    <div
      className={`
        group relative h-full w-full overflow-visible rounded-[var(--node-radius)] border bg-surface-dark/88 p-1.5 transition-colors duration-150
        ${selected
          ? 'border-accent shadow-[0_0_0_1px_rgba(59,130,246,0.32)]'
          : 'border-[rgba(15,23,42,0.22)] hover:border-[rgba(15,23,42,0.34)] dark:border-[rgba(255,255,255,0.22)] dark:hover:border-[rgba(255,255,255,0.34)]'}
      `}
      style={{ width: resolvedWidth, height: resolvedHeight }}
      onClick={() => setSelectedNode(id)}
    >
      <NodeHeader
        className={NODE_HEADER_FLOATING_POSITION_CLASS}
        icon={<FileText className="h-4 w-4" />}
        titleText={resolvedTitle}
        editable
        onTitleChange={(nextTitle) => updateNodeData(id, { displayName: nextTitle })}
      />

      <textarea
        value={content}
        onChange={(event) => updateNodeData(id, { content: event.target.value })}
        onMouseDown={(event) => event.stopPropagation()}
        placeholder={t('node.article.placeholder')}
        className="nodrag nowheel h-full w-full resize-none overflow-auto rounded-[calc(var(--node-radius)-6px)] border border-white/10 bg-bg-dark/55 px-3 py-3 text-sm leading-6 text-text-dark outline-none placeholder:text-text-muted/70"
      />

      <Handle
        type="source"
        id="source"
        position={Position.Right}
        className="!-right-1.5 !h-3.5 !w-3.5 !border-2 !border-surface-dark !bg-accent hover:!scale-125 transition-transform"
      />
      <NodeResizeHandle
        minWidth={MIN_WIDTH}
        minHeight={MIN_HEIGHT}
        maxWidth={MAX_WIDTH}
        maxHeight={MAX_HEIGHT}
        positions={ALL_EDGES}
      />
    </div>
  );
});

ArticleNode.displayName = 'ArticleNode';
