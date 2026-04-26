import { memo, useEffect, useMemo, useState } from 'react';
import { Handle, Position, useUpdateNodeInternals, type NodeProps } from '@xyflow/react';
import { Table, Plus, Download, RefreshCw, X } from 'lucide-react';

import { type TableEditorNodeData } from '@/features/canvas/domain/canvasNodes';
import { NodeHeader, NODE_HEADER_FLOATING_POSITION_CLASS } from '@/features/canvas/ui/NodeHeader';
import { ALL_EDGES, NodeResizeHandle } from '@/features/canvas/ui/NodeResizeHandle';
import { useCanvasStore } from '@/stores/canvasStore';
import { graphTextResolver } from '@/features/canvas/application/canvasServices';

type TableEditorNodeProps = NodeProps & {
  id: string;
  data: TableEditorNodeData;
  selected?: boolean;
};

const DEFAULT_WIDTH = 720;
const DEFAULT_HEIGHT = 480;
const MIN_WIDTH = 400;
const MIN_HEIGHT = 300;

function parseMarkdownTable(md: string): string[][] {
  const lines = md.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') && l.endsWith('|'));
  if (lines.length < 2) return [];
  return lines
    .filter((l) => !/^\|[\s:\-\|]+\|$/.test(l.replace(/ /g, '')))
    .map(l => l.split('|').slice(1, -1).map(c => c.trim()));
}

function toMarkdownTable(grid: string[][]): string {
  if (!grid.length || !grid[0]) return '';
  const colCount = Math.max(...grid.map(r => r.length));

  const formatted = grid.map((row) => {
    const padded = Array.from({length: colCount}).map((_, i) => (row[i] || '').replace(/\|/g, '&#124;'));
    return '| ' + padded.join(' | ') + ' |';
  });

  const separator = '|' + Array.from({length: colCount}).map(() => '---').join('|') + '|';
  formatted.splice(1, 0, separator);
  return formatted.join('\n');
}

const TableCellWidget = memo(({
  initialValue,
  rowIdx,
  colIdx,
  onChange
}: {
  initialValue: string;
  rowIdx: number;
  colIdx: number;
  onChange: (rIdx: number, cIdx: number, val: string) => void;
}) => {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(initialValue);

  useEffect(() => { setVal(initialValue); }, [initialValue]);

  if (editing) {
    return (
      <textarea
        autoFocus
        value={val}
        onChange={e => {
          setVal(e.target.value);
          e.target.style.height = 'auto'; // Reset height bounds
          e.target.style.height = `${e.target.scrollHeight}px`; // Auto expand
        }}
        onBlur={() => {
          setEditing(false);
          if (val !== initialValue) {
            onChange(rowIdx, colIdx, val);
          }
        }}
        onMouseDown={e => e.stopPropagation()}
        className="w-full bg-surface-dark px-3 py-2 text-[12px] text-text font-medium outline-none focus:bg-accent/10 resize-none leading-relaxed block overflow-hidden shadow-inner"
        style={{ minHeight: '40px' }}
      />
    );
  }

  return (
    <div
      onDoubleClick={() => setEditing(true)}
      className="w-full bg-transparent px-3 py-2 text-[12px] text-text font-medium cursor-text min-h-[40px] whitespace-pre-wrap break-words leading-relaxed hover:bg-white/[0.04]"
    >
      {val || <span className="text-transparent select-none">[]</span>}
    </div>
  );
});

export const TableEditorNode = memo(({ id, data, selected, width, height }: TableEditorNodeProps) => {
  const updateNodeInternals = useUpdateNodeInternals();
  const setSelectedNode = useCanvasStore(s => s.setSelectedNode);
  const updateNodeData = useCanvasStore(s => s.updateNodeData);
  const nodes = useCanvasStore(s => s.nodes);
  const edges = useCanvasStore(s => s.edges);

  const [localText, setLocalText] = useState(data.text || '');
  const [grid, setGrid] = useState<string[][]>([]);

  const incomingTexts = useMemo(
    () => graphTextResolver.collectInputTexts(id, nodes, edges),
    [edges, id, nodes]
  );
  const hasUpstream = incomingTexts.length > 0;

  useEffect(() => {
    if (incomingTexts.length > 0 && !data.text) {
      const merged = incomingTexts.join('\n\n');
      setLocalText(merged);
      updateNodeData(id, { text: merged });
    }
  }, [incomingTexts, data.text, id, updateNodeData]);

  useEffect(() => {
    const parsed = parseMarkdownTable(localText);
    if (parsed.length > 0) {
      setGrid(parsed);
    } else {
      setGrid([
        ['#', '列1', '列2'],
        ['1', '数据', '数据']
      ]);
    }
  }, [localText]);

  const activeMode = data.activeMode || 'table';
  const setActiveMode = (mode: 'table' | 'markdown') => updateNodeData(id, { activeMode: mode });

  const resolvedWidth = Math.max(MIN_WIDTH, Math.round(width ?? DEFAULT_WIDTH));
  const resolvedHeight = Math.max(MIN_HEIGHT, Math.round(height ?? DEFAULT_HEIGHT));

  useEffect(() => {
    updateNodeInternals(id);
  }, [id, resolvedWidth, resolvedHeight, updateNodeInternals]);

  const handleAddRow = () => {
    const cols = grid.length > 0 ? grid[0].length : 3;
    const newGrid = [...grid, Array(cols).fill('')];
    setGrid(newGrid);
    updateNodeData(id, { text: toMarkdownTable(newGrid) });
    setLocalText(toMarkdownTable(newGrid));
  };

  const handleAddCol = () => {
    const newGrid = grid.map(row => [...row, '']);
    setGrid(newGrid);
    updateNodeData(id, { text: toMarkdownTable(newGrid) });
    setLocalText(toMarkdownTable(newGrid));
  };

  const handleRemoveRow = (rIdx: number) => {
    if (rIdx === 0 && grid.length === 1) return;
    const newGrid = grid.filter((_, i) => i !== rIdx);
    setGrid(newGrid);
    updateNodeData(id, { text: toMarkdownTable(newGrid) });
    setLocalText(toMarkdownTable(newGrid));
  };

  const handleCellChange = (rIdx: number, cIdx: number, val: string) => {
    const newGrid = [...grid];
    newGrid[rIdx] = [...newGrid[rIdx]];
    newGrid[rIdx][cIdx] = val;
    setGrid(newGrid);
    const newMd = toMarkdownTable(newGrid);
    updateNodeData(id, { text: newMd });
    setLocalText(newMd);
  };

  const syncOriginal = () => {
     if (incomingTexts.length > 0) {
        const merged = incomingTexts.join('\n\n');
        setLocalText(merged);
        updateNodeData(id, { text: merged });
     }
  };

  const downloadText = () => {
    const blob = new Blob([localText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `table_export_${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const containerClass = [
    'flex flex-col overflow-hidden rounded-xl border bg-surface/95 shadow-2xl backdrop-blur-md transition-shadow',
    selected ? 'border-accent ring-2 ring-accent/20 shadow-accent/10' : 'border-[rgba(255,255,255,0.08)]',
  ].join(' ');

  return (
    <div className={containerClass} style={{ width: resolvedWidth, height: activeMode === 'table' ? 'auto' : resolvedHeight }} onClick={() => setSelectedNode(id)}>
      <Handle type="target" id="target" position={Position.Left} className="!-left-1.5 !h-3.5 !w-3.5 !border-2 !border-surface-dark !bg-accent" />
      <Handle type="source" id="source" position={Position.Right} className="!-right-1.5 !h-3.5 !w-3.5 !border-2 !border-surface-dark !bg-accent" />

      <NodeHeader
        className={NODE_HEADER_FLOATING_POSITION_CLASS}
        icon={<Table className="h-4 w-4" />}
        titleText={data.displayName || '表格编辑器'}
        editable
        onTitleChange={(nextTitle) => updateNodeData(id, { displayName: nextTitle })}
      />

      <div className="flex shrink-0 items-center justify-between border-b border-[rgba(255,255,255,0.06)] bg-bg-dark/40 px-3 py-2 mt-4">
        <div className="flex items-center gap-1 rounded-md bg-bg p-1 border border-[rgba(255,255,255,0.06)]">
          <button
            onClick={() => setActiveMode('table')}
            className={`px-3 py-1 text-[11px] font-medium rounded-sm transition-colors ${activeMode === 'table' ? 'bg-surface text-text shadow-sm' : 'text-text-muted hover:text-text'}`}
          >
            表格
          </button>
          <button
            onClick={() => setActiveMode('markdown')}
            className={`px-3 py-1 text-[11px] font-medium rounded-sm transition-colors ${activeMode === 'markdown' ? 'bg-surface text-text shadow-sm' : 'text-text-muted hover:text-text'}`}
          >
            Markdown
          </button>
        </div>

        <div className="flex items-center gap-2">
          {hasUpstream && (
            <button onClick={syncOriginal} className="flex items-center gap-1.5 rounded border border-[rgba(255,255,255,0.06)] bg-surface px-2 py-1 text-[11px] text-text-muted hover:text-text transition-colors">
              <RefreshCw className="h-3 w-3" /> 读取上游
            </button>
          )}
          <button onClick={downloadText} title="导出 Markdown" className="flex h-6 w-6 items-center justify-center rounded border border-[rgba(255,255,255,0.06)] bg-surface text-text-muted hover:text-text transition-colors">
            <Download className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col bg-bg-dark/30 relative" style={{ overflow: activeMode === 'table' ? 'visible' : 'hidden' }}>
        {activeMode === 'table' ? (
          <div className="w-full flex-col p-3" style={{ height: 'auto' }}>
             <div className="flex justify-end gap-2 mb-2 shrink-0">
               <button onClick={handleAddRow} className="flex items-center gap-1 text-[11px] font-medium text-text-muted hover:text-text bg-surface px-2 py-1 rounded border border-[rgba(255,255,255,0.06)]">
                 <Plus className="h-3 w-3" /> 行+
               </button>
               <button onClick={handleAddCol} className="flex items-center gap-1 text-[11px] font-medium text-text-muted hover:text-text bg-surface px-2 py-1 rounded border border-[rgba(255,255,255,0.06)]">
                 <Plus className="h-3 w-3" /> 列+
               </button>
             </div>

             <div className="w-full overflow-x-auto overflow-y-visible border border-[rgba(255,255,255,0.06)] rounded-md bg-surface/50">
               <table className="w-full text-left border-collapse relative">
                 <thead className="sticky top-0 z-10 bg-bg-dark shadow-sm">
                   {grid.length > 0 && (
                     <tr>
                       <th className="w-8 p-0 border-b border-r border-[rgba(255,255,255,0.06)] bg-bg/50"></th>
                       {grid[0].map((c, cIdx) => (
                         <th key={'h'+cIdx} className="p-0 border-b border-r border-[rgba(255,255,255,0.06)] min-w-[200px]">
                           <input
                             value={c}
                             onChange={e => handleCellChange(0, cIdx, e.target.value)}
                             onMouseDown={e => e.stopPropagation()}
                             className="w-full bg-transparent px-3 py-2 text-[12px] font-semibold text-text outline-none focus:bg-accent/10"
                           />
                         </th>
                       ))}
                     </tr>
                   )}
                 </thead>
                 <tbody>
                   {grid.slice(1).map((row, rIdx) => (
                     <tr key={'r'+(rIdx+1)} className="group hover:bg-white/[0.02] transition-colors">
                       <td className="w-8 border-b border-r border-[rgba(255,255,255,0.06)] p-0 bg-bg/50 text-center text-[10px] text-text-muted/50 align-top pt-2 relative">
                         <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                           <button
                             onClick={() => handleRemoveRow(rIdx + 1)}
                             className="text-red-500/70 hover:text-red-500 transition-colors p-1"
                           >
                             <X className="h-3 w-3" />
                           </button>
                         </div>
                         <span className="group-hover:opacity-0">{rIdx + 1}</span>
                       </td>
                       {row.map((cell, cIdx) => (
                         <td key={'c'+cIdx} className="border-b border-r border-[rgba(255,255,255,0.06)] p-0 align-top">
                           <TableCellWidget
                             initialValue={cell}
                             rowIdx={rIdx + 1}
                             colIdx={cIdx}
                             onChange={handleCellChange}
                           />
                         </td>
                       ))}
                     </tr>
                   ))}
                 </tbody>
               </table>
             </div>
          </div>
        ) : (
          <div className="flex-1 p-3 flex flex-col min-h-0 relative h-full">
            <div className="absolute inset-x-3 inset-y-3">
              <textarea
                 value={localText}
                 onChange={e => {
                   setLocalText(e.target.value);
                   updateNodeData(id, { text: e.target.value });
                 }}
                 onMouseDown={e => e.stopPropagation()}
                 className="ui-scrollbar h-full w-full resize-none rounded-md border border-[rgba(255,255,255,0.06)] bg-surface/50 p-4 text-[12px] leading-relaxed text-text font-medium focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      <NodeResizeHandle minWidth={MIN_WIDTH} minHeight={MIN_HEIGHT} maxWidth={1600} maxHeight={1200} positions={ALL_EDGES} />
    </div>
  );
});

TableEditorNode.displayName = 'TableEditorNode';
