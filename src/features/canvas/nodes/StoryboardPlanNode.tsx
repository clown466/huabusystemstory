import {
  type MouseEvent as ReactMouseEvent,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Handle, Position, useUpdateNodeInternals, type NodeProps } from '@xyflow/react';
import { ChevronDown, Sparkles } from 'lucide-react';

import { UiButton, UiInput, UiSelect, UiTextArea } from '@/components/ui';
import { canvasAiGateway, graphTextResolver } from '@/features/canvas/application/canvasServices';
import { resolveErrorContent, showErrorDialog } from '@/features/canvas/application/errorDialog';
import {
  clampStoryboardPlanFrameCount,
  composeStoryboardPlanPrompt,
  resolveStoryboardPlanChatConfig,
  resolveStoryboardPlanFrameCount,
  resolveStoryboardPlanSystemPrompt,
  type StoryboardPlanLayoutPreset,
} from '@/features/canvas/application/storyboardPlanning';
import {
  CANVAS_NODE_TYPES,
  type StoryboardPlanNodeData,
} from '@/features/canvas/domain/canvasNodes';
import { resolveNodeDisplayName } from '@/features/canvas/domain/nodeDisplay';
import {
  DEFAULT_CHAT_MODEL_ID,
  getChatModel,
  listChatModels,
} from '@/features/canvas/models';
import { NodeHeader, NODE_HEADER_FLOATING_POSITION_CLASS } from '@/features/canvas/ui/NodeHeader';
import { ALL_EDGES, NodeResizeHandle } from '@/features/canvas/ui/NodeResizeHandle';
import {
  NODE_CONTROL_CHIP_CLASS,
  NODE_CONTROL_ICON_CLASS,
  NODE_CONTROL_PRIMARY_BUTTON_CLASS,
} from '@/features/canvas/ui/nodeControlStyles';
import { useCanvasStore } from '@/stores/canvasStore';
import { useSettingsStore } from '@/stores/settingsStore';

type StoryboardPlanNodeProps = NodeProps & {
  id: string;
  data: StoryboardPlanNodeData;
  selected?: boolean;
};

const DEFAULT_WIDTH = 520;
const DEFAULT_HEIGHT = 460;
const MIN_WIDTH = 420;
const MIN_HEIGHT = 460;
const MAX_WIDTH = 1200;
const MAX_HEIGHT = 1400;
const COLLAPSED_WIDTH = 220;
const COLLAPSED_HEIGHT = 42;

const LAYOUT_OPTIONS: Array<{ value: StoryboardPlanLayoutPreset; label: string }> = [
  { value: 'auto', label: '原' },
  { value: '3x3', label: '3x3' },
  { value: '4x4', label: '4x4' },
  { value: '5x5', label: '5x5' },
  { value: 'custom', label: '自定义' },
];

function resolveLayoutPreset(value: unknown): StoryboardPlanLayoutPreset {
  if (value === '3x3' || value === '4x4' || value === '5x5' || value === 'custom') {
    return value;
  }

  return 'auto';
}

function resolveCustomFrameCount(value: unknown): number {
  return clampStoryboardPlanFrameCount(typeof value === 'number' ? value : Number(value) || 12);
}

function resolveExpandedDimension(
  actualValue: number,
  rememberedValue: number,
  collapsedValue: number
): number {
  if (actualValue <= collapsedValue && rememberedValue > collapsedValue) {
    return rememberedValue;
  }

  return actualValue;
}

function SectionHeader({ title, meta }: { title: string; meta?: string }) {
  return (
    <div className="mb-2 flex h-5 items-center justify-between gap-2">
      <div className="text-xs font-medium text-text-dark">{title}</div>
      {meta ? <div className="truncate text-[11px] text-text-muted">{meta}</div> : null}
    </div>
  );
}

export const StoryboardPlanNode = memo(
  ({ id, data, selected, width, height }: StoryboardPlanNodeProps) => {
    const updateNodeInternals = useUpdateNodeInternals();
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);
    const updateNodeData = useCanvasStore((state) => state.updateNodeData);
    const updateNodeDimensions = useCanvasStore((state) => state.updateNodeDimensions);
    const nodes = useCanvasStore((state) => state.nodes);
    const edges = useCanvasStore((state) => state.edges);
    const chatGlobalApiKey = useSettingsStore((state) => state.chatGlobalApiKey);
    const chatGlobalBaseUrl = useSettingsStore((state) => state.chatGlobalBaseUrl);
    const chatModelConfigs = useSettingsStore((state) => state.chatModelConfigs);

    const [error, setError] = useState<string | null>(null);
    const [collapsed, setCollapsed] = useState(false);

    const layoutPreset = resolveLayoutPreset(data.layoutPreset);
    const customFrameCount = resolveCustomFrameCount(data.customFrameCount);
    const resultText = typeof data.result === 'string' ? data.result : '';
    const systemPrompt = typeof data.prompt === 'string' ? data.prompt : '';
    const resolvedTitle = useMemo(
      () => resolveNodeDisplayName(CANVAS_NODE_TYPES.storyboardPlan, data),
      [data]
    );
    const resolvedWidth = Math.max(MIN_WIDTH, Math.round(width ?? DEFAULT_WIDTH));
    const resolvedHeight = Math.max(MIN_HEIGHT, Math.round(height ?? DEFAULT_HEIGHT));
    const expandedSizeRef = useRef({ width: resolvedWidth, height: resolvedHeight });
    const renderedWidth = collapsed
      ? COLLAPSED_WIDTH
      : resolveExpandedDimension(resolvedWidth, expandedSizeRef.current.width, COLLAPSED_WIDTH);
    const renderedHeight = collapsed
      ? COLLAPSED_HEIGHT
      : resolveExpandedDimension(resolvedHeight, expandedSizeRef.current.height, COLLAPSED_HEIGHT);

    useEffect(() => {
      if (!collapsed) {
        expandedSizeRef.current = { width: resolvedWidth, height: resolvedHeight };
      }
    }, [collapsed, resolvedHeight, resolvedWidth]);

    const incomingTexts = useMemo(
      () => graphTextResolver.collectInputTexts(id, nodes, edges),
      [edges, id, nodes]
    );
    const articleCount = incomingTexts.length;
    const chatModels = useMemo(() => listChatModels(), []);
    const selectedModelId =
      typeof data.model === 'string' && data.model.trim() ? data.model : DEFAULT_CHAT_MODEL_ID;
    const selectedModel = useMemo(() => getChatModel(selectedModelId), [selectedModelId]);
    const resolvedChatConfig = useMemo(
      () =>
        resolveStoryboardPlanChatConfig({
          globalApiKey: chatGlobalApiKey,
          globalBaseUrl: chatGlobalBaseUrl,
          apiKey: chatModelConfigs[selectedModel.id]?.apiKey,
          baseUrl: chatModelConfigs[selectedModel.id]?.baseUrl,
          model: chatModelConfigs[selectedModel.id]?.modelId || selectedModel.defaultModelId,
        }),
      [
        chatGlobalApiKey,
        chatGlobalBaseUrl,
        chatModelConfigs,
        selectedModel.defaultModelId,
        selectedModel.id,
      ]
    );
    const frameCount = useMemo(
      () => resolveStoryboardPlanFrameCount(layoutPreset, customFrameCount),
      [customFrameCount, layoutPreset]
    );
    const frameCountHint =
      frameCount === null ? '数量由模型决定' : `输出 ${frameCount} 个分镜`;
    const usingCustomSystemPrompt = systemPrompt.trim().length > 0;
    const isGenerating = Boolean(data.isGenerating);

    const handleGenerate = useCallback(async () => {
      if (incomingTexts.length === 0) {
        const message = '请先连接至少一个文章节点';
        setError(message);
        await showErrorDialog(message, '错误');
        return;
      }

      if (!resolvedChatConfig.apiKey) {
        const message = '请先在设置里配置 Chat 模型密钥';
        setError(message);
        await showErrorDialog(message, '错误');
        return;
      }

      setError(null);
      updateNodeData(id, {
        isGenerating: true,
        generationStartedAt: Date.now(),
        generationDurationMs: 45000,
      });

      try {
        const result = await canvasAiGateway.generateChatText({
          prompt: composeStoryboardPlanPrompt(incomingTexts),
          systemPrompt: resolveStoryboardPlanSystemPrompt(systemPrompt, frameCount),
          apiKey: resolvedChatConfig.apiKey,
          baseUrl: resolvedChatConfig.baseUrl,
          model: resolvedChatConfig.model,
        });

        updateNodeData(id, {
          result,
          isGenerating: false,
          generationStartedAt: null,
        });
      } catch (generationError) {
        const resolvedError = resolveErrorContent(generationError, '分镜规划失败');
        setError(resolvedError.message);
        updateNodeData(id, {
          isGenerating: false,
          generationStartedAt: null,
        });
        await showErrorDialog(resolvedError.message, '错误', resolvedError.details);
      }
    }, [
      frameCount,
      id,
      incomingTexts,
      resolvedChatConfig.apiKey,
      resolvedChatConfig.baseUrl,
      resolvedChatConfig.model,
      systemPrompt,
      updateNodeData,
    ]);

    useEffect(() => {
      updateNodeInternals(id);
      const timer = window.setTimeout(() => updateNodeInternals(id), 750);
      return () => window.clearTimeout(timer);
    }, [collapsed, id, resolvedHeight, resolvedWidth, updateNodeInternals]);

    const handleToggleCollapsed = useCallback(
      (event: ReactMouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();

        if (collapsed) {
          updateNodeDimensions(id, expandedSizeRef.current);
          setCollapsed(false);
          return;
        }

        expandedSizeRef.current = { width: resolvedWidth, height: resolvedHeight };
        updateNodeDimensions(id, {
          width: COLLAPSED_WIDTH,
          height: COLLAPSED_HEIGHT,
        });
        setCollapsed(true);
      },
      [collapsed, id, resolvedHeight, resolvedWidth, updateNodeDimensions]
    );

    return (
      <div
        className={`
          group relative flex w-full flex-col overflow-visible rounded-[var(--node-radius)] border bg-surface/80 p-3 backdrop-blur-3xl transition-[border-color,box-shadow,transform] duration-300
          ${
            selected
              ? 'z-20 border-text shadow-[0_24px_60px_-12px_rgba(0,0,0,0.3)] dark:shadow-[0_24px_60px_-12px_rgba(255,255,255,0.2)]'
              : 'border-[rgba(0,0,0,0.06)] opacity-95 hover:border-text/30 hover:opacity-100 hover:shadow-[0_12px_32px_rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)]'
          }
        `}
        style={{ width: renderedWidth, height: renderedHeight }}
        onClick={() => setSelectedNode(id)}
      >
        <div className="absolute -top-8 right-2 z-50 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <button
            onClick={handleToggleCollapsed}
            className="flex h-6 w-6 items-center justify-center rounded-full border border-[rgba(0,0,0,0.1)] bg-surface/80 text-text shadow-sm transition-colors hover:bg-text hover:text-bg"
          >
            <ChevronDown
              className={`h-3 w-3 transition-transform duration-500 ${collapsed ? '-rotate-90' : 'rotate-0'}`}
            />
          </button>
        </div>

        <NodeHeader
          className={NODE_HEADER_FLOATING_POSITION_CLASS}
          icon={<Sparkles className="h-4 w-4" />}
          titleText={resolvedTitle}
          editable
          onTitleChange={(nextTitle) => updateNodeData(id, { displayName: nextTitle })}
        />

        {!collapsed ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 pt-1">
            <div className="shrink-0 rounded-lg border border-white/10 bg-bg-dark/45 px-3 py-2 text-xs text-text-muted">
              {articleCount > 0
                ? `已连接文章节点 ${articleCount} 个`
                : '请先连接文章节点'}
            </div>

            <div className="shrink-0 rounded-xl border border-white/10 bg-bg-dark/45 p-2">
              <SectionHeader title="输出布局" meta={frameCountHint} />
              <div className="flex flex-wrap items-center gap-1.5">
                {LAYOUT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`h-7 rounded-md border px-2 text-xs transition-colors ${
                      layoutPreset === option.value
                        ? 'border-accent/60 bg-accent/15 text-text-dark'
                        : 'border-white/12 bg-bg-dark/70 text-text-muted hover:border-white/20 hover:text-text-dark'
                    }`}
                    onClick={(event) => {
                      event.stopPropagation();
                      updateNodeData(id, { layoutPreset: option.value });
                    }}
                  >
                    {option.label}
                  </button>
                ))}

                {layoutPreset === 'custom' ? (
                  <UiInput
                    type="number"
                    min={1}
                    max={60}
                    value={customFrameCount}
                    className="h-7 w-24 !px-2 !py-1 text-xs"
                    onMouseDown={(event) => event.stopPropagation()}
                    onChange={(event) =>
                      updateNodeData(id, {
                        customFrameCount: clampStoryboardPlanFrameCount(
                          Number(event.target.value) || 1
                        ),
                      })
                    }
                  />
                ) : null}
              </div>
            </div>

            <div className="grid min-h-0 flex-1 grid-rows-2 gap-2">
              <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-bg-dark/45 p-2">
                <SectionHeader
                  title="系统提示词"
                  meta={usingCustomSystemPrompt ? '已自定义' : '使用默认提示词'}
                />
                <UiTextArea
                  value={systemPrompt}
                  onChange={(event) => updateNodeData(id, { prompt: event.target.value })}
                  onMouseDown={(event) => event.stopPropagation()}
                  className="nodrag nowheel min-h-0 flex-1 !rounded-lg !border-white/10 !bg-bg-dark/70 !px-3 !py-2 text-xs leading-5"
                  placeholder="留空时使用默认分镜规划提示词；填写后将完整替代系统提示词。"
                />
              </div>

              <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-bg-dark/45 p-2">
                <SectionHeader
                  title="JSON 输出"
                  meta={resultText.trim() ? '已生成' : '等待生成'}
                />
                <UiTextArea
                  value={resultText}
                  onChange={(event) => updateNodeData(id, { result: event.target.value })}
                  onMouseDown={(event) => event.stopPropagation()}
                  className="nodrag nowheel min-h-0 flex-1 !rounded-lg !border-white/10 !bg-bg-dark/70 !px-3 !py-2 text-xs leading-5"
                  placeholder="这里会显示分镜规划 JSON 结果。"
                />
              </div>
            </div>

            {error ? <div className="shrink-0 text-xs text-red-400">{error}</div> : null}

            <div className="mt-auto shrink-0 rounded-xl border border-white/10 bg-bg-dark/55 p-2">
              <div className="flex items-center gap-2">
                <UiSelect
                  value={selectedModel.id}
                  className={`w-[160px] shrink-0 ${NODE_CONTROL_CHIP_CLASS}`}
                  onMouseDown={(event) => event.stopPropagation()}
                  onChange={(event) => updateNodeData(id, { model: event.target.value })}
                >
                  {chatModels.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.displayName}
                    </option>
                  ))}
                </UiSelect>

                <div className="min-w-0 flex-1 truncate text-[11px] text-text-muted">
                  {articleCount > 0 ? '从上游文章生成分镜 JSON' : '等待文章节点输入'}
                </div>

                <UiButton
                  variant="primary"
                  size="sm"
                  disabled={isGenerating}
                  className={`shrink-0 ${NODE_CONTROL_PRIMARY_BUTTON_CLASS}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleGenerate();
                  }}
                >
                  <Sparkles className={NODE_CONTROL_ICON_CLASS} strokeWidth={2.8} />
                  {isGenerating ? '生成中...' : '生成'}
                </UiButton>
              </div>
            </div>
          </div>
        ) : null}

        <Handle
          type="target"
          id="target"
          position={Position.Left}
          className="!-left-1.5 !h-3.5 !w-3.5 !border-2 !border-surface-dark !bg-accent transition-transform hover:!scale-125"
        />
        <Handle
          type="source"
          id="source"
          position={Position.Right}
          className="!-right-1.5 !h-3.5 !w-3.5 !border-2 !border-surface-dark !bg-accent transition-transform hover:!scale-125"
        />
        {!collapsed ? (
          <NodeResizeHandle
            minWidth={MIN_WIDTH}
            minHeight={MIN_HEIGHT}
            maxWidth={MAX_WIDTH}
            maxHeight={MAX_HEIGHT}
            positions={ALL_EDGES}
          />
        ) : null}
      </div>
    );
  }
);

StoryboardPlanNode.displayName = 'StoryboardPlanNode';
