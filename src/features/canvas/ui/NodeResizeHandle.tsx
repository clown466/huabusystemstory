import { NodeResizeControl } from '@xyflow/react';

type ResizePosition =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

type NodeResizeHandleProps = {
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  /** Which edges/corners to show resize handles on. Defaults to bottom-right only. */
  positions?: ResizePosition[];
};

const DEFAULT_MIN_WIDTH = 160;
const DEFAULT_MIN_HEIGHT = 100;
const DEFAULT_MAX_WIDTH = 1400;
const DEFAULT_MAX_HEIGHT = 1400;

const ALL_EDGES: ResizePosition[] = [
  'top',
  'bottom',
  'left',
  'right',
  'bottom-left',
  'bottom-right',
];

const POSITION_STYLES: Record<ResizePosition, string> = {
  top: '!absolute !-top-2 !left-2 !right-2 !h-5 !w-auto !min-h-0 !min-w-0 !rounded-none !border-0 !bg-transparent !p-0 !cursor-ns-resize !z-[20]',
  bottom: '!absolute !-bottom-2 !left-2 !right-2 !h-5 !w-auto !min-h-0 !min-w-0 !rounded-none !border-0 !bg-transparent !p-0 !cursor-ns-resize !z-[20]',
  left: '!absolute !top-2 !bottom-2 !-left-2 !w-5 !h-auto !min-h-0 !min-w-0 !rounded-none !border-0 !bg-transparent !p-0 !cursor-ew-resize !z-[20]',
  right: '!absolute !top-2 !bottom-2 !-right-2 !w-5 !h-auto !min-h-0 !min-w-0 !rounded-none !border-0 !bg-transparent !p-0 !cursor-ew-resize !z-[20]',
  'top-left': '!absolute !-top-3 !-left-3 !h-6 !w-6 !min-h-0 !min-w-0 !rounded-none !border-0 !bg-transparent !p-0 !cursor-nwse-resize !z-[30]',
  'top-right': '!absolute !-top-3 !-right-3 !h-6 !w-6 !min-h-0 !min-w-0 !rounded-none !border-0 !bg-transparent !p-0 !cursor-nesw-resize !z-[30]',
  'bottom-left': '!absolute !-bottom-3 !-left-3 !h-6 !w-6 !min-h-0 !min-w-0 !rounded-none !border-0 !bg-transparent !p-0 !cursor-nesw-resize !z-[30]',
  'bottom-right': '!absolute !-bottom-3 !-right-3 !h-6 !w-6 !min-h-0 !min-w-0 !rounded-none !border-0 !bg-transparent !p-0 !opacity-0 transition-opacity duration-100 hover:!opacity-100 focus-within:!opacity-100 !z-[30]',
};

export function NodeResizeHandle({
  minWidth = DEFAULT_MIN_WIDTH,
  minHeight = DEFAULT_MIN_HEIGHT,
  maxWidth = DEFAULT_MAX_WIDTH,
  maxHeight = DEFAULT_MAX_HEIGHT,
  positions,
}: NodeResizeHandleProps) {
  const resolvedPositions = positions ?? ['bottom-right'];

  return (
    <>
      {resolvedPositions.map((pos) => (
        <NodeResizeControl
          key={pos}
          minWidth={minWidth}
          minHeight={minHeight}
          maxWidth={maxWidth}
          maxHeight={maxHeight}
          position={pos}
          className={POSITION_STYLES[pos]}
        >
          {pos === 'bottom-right' && (
            <div className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r border-white/35 transition-colors hover:border-accent" />
          )}
        </NodeResizeControl>
      ))}
    </>
  );
}

export { ALL_EDGES };
