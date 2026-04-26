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

import { UiButton, UiSelect } from '@/components/ui';
import { canvasAiGateway, graphTextResolver } from '@/features/canvas/application/canvasServices';
import { resolveErrorContent, showErrorDialog } from '@/features/canvas/application/errorDialog';
import {
  composeMetaPromptUserMessage,
  META_PROMPT_MODE_LABELS,
  resolveMetaPromptChatConfig,
  resolveMetaPromptSystemPrompt,
} from '@/features/canvas/application/metaPromptGeneration';
import {
  CANVAS_NODE_TYPES,
  META_PROMPT_MODES,
  type MetaPromptMode,
  type MetaPromptNodeData,
  type MetaPromptResults,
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

type MetaPromptNodeProps = NodeProps & {
  id: string;
  data: MetaPromptNodeData;
  selected?: boolean;
};

const DEFAULT_WIDTH = 520;
const DEFAULT_HEIGHT = 560;
const MIN_WIDTH = 400;
const MIN_HEIGHT = 460;
const MAX_WIDTH = 1200;
const MAX_HEIGHT = 1600;
const COLLAPSED_WIDTH = 220;
const COLLAPSED_HEIGHT = 42;

const PROMPT_PLACEHOLDERS: Record<MetaPromptMode, string> = {
  generate:
    '描述你的需求，例如：把小说章节转成结构化分镜提示词，要求输出 JSON。',
  optimize: '粘贴你想优化的提示词。',
  evaluate: '粘贴你想评估的提示词。',
  extract: '粘贴多个提示词样本，可用 --- 分隔。',
  explain: '粘贴你想拆解分析的提示词案例。',
};

const PROMPT_LABELS: Record<MetaPromptMode, string> = {
  generate: '需求描述',
  optimize: '待优化提示词',
  evaluate: '待评估提示词',
  extract: '提示词样本',
  explain: '提示词案例',
};

const PROBLEM_FIELD_LABELS: Record<MetaPromptMode, string> = {
  generate: '',
  optimize: '当前问题',
  evaluate: '评估上下文',
  extract: '分析要求',
  explain: '关注重点',
};

const PROBLEM_FIELD_PLACEHOLDERS: Record<MetaPromptMode, string> = {
  generate: '',
  optimize: '例如：输出格式不稳定、角色约束不清、内容跑偏。',
  evaluate: '例如：用于小说转分镜、目标是稳定输出结构化结果。',
  extract: '例如：重点提取这些样本的结构套路和共性策略。',
  explain: '例如：重点解释它为什么能稳定控制输出格式。',
};

function resolveMode(value: unknown): MetaPromptMode {
  if (
    value === 'generate'
    || value === 'optimize'
    || value === 'evaluate'
    || value === 'extract'
    || value === 'explain'
  ) {
    return value;
  }

  return 'generate';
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

export const MetaPromptNode = memo(
  ({ id, data, selected, width, height }: MetaPromptNodeProps) => {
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

    const mode = resolveMode(data.mode);
    const promptText = typeof data.prompt === 'string' ? data.prompt : '';
    const problemText = typeof data.problemDescription === 'string' ? data.problemDescription : '';
    const allResults: MetaPromptResults = data.results ?? {
      generate: '',
      optimize: '',
      evaluate: '',
      extract: '',
      explain: '',
    };
    const resultText = typeof allResults[mode] === 'string' ? allResults[mode] : '';
    const resolvedTitle = useMemo(
      () => resolveNodeDisplayName(CANVAS_NODE_TYPES.metaPrompt, data),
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
    const upstreamCount = incomingTexts.length;

    const chatModels = useMemo(() => listChatModels(), []);
    const selectedModelId =
      typeof data.model === 'string' && data.model.trim() ? data.model : DEFAULT_CHAT_MODEL_ID;
    const selectedModel = useMemo(() => getChatModel(selectedModelId), [selectedModelId]);
    const resolvedChatConfig = useMemo(
      () =>
        resolveMetaPromptChatConfig({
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
    const isGenerating = Boolean(data.isGenerating);
    const showProblemField = mode !== 'generate';

    const handleGenerate = useCallback(async () => {
      if (!promptText.trim()) {
        const message =
          mode === 'generate'
            ? '请先输入你的需求描述'
            : mode === 'optimize'
              ? '请先输入待优化提示词'
              : mode === 'evaluate'
                ? '请先输入待评估提示词'
                : mode === 'extract'
                  ? '请先输入待分析的提示词样本'
                  : '请先输入待拆解的提示词案例';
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
        generationDurationMs: 60000,
      });

      try {
        const result = await canvasAiGateway.generateChatText({
          prompt: composeMetaPromptUserMessage(mode, promptText, problemText, incomingTexts),
          systemPrompt: resolveMetaPromptSystemPrompt(mode),
          apiKey: resolvedChatConfig.apiKey,
          baseUrl: resolvedChatConfig.baseUrl,
          model: resolvedChatConfig.model,
        });

        updateNodeData(id, {
          results: { ...allResults, [mode]: result },
          isGenerating: false,
          generationStartedAt: null,
        });
      } catch (generationError) {
        const resolvedError = resolveErrorContent(generationError, '元提示词生成失败');
        setError(resolvedError.message);
        updateNodeData(id, {
          isGenerating: false,
          generationStartedAt: null,
        });
        await showErrorDialog(resolvedError.message, '错误', resolvedError.details);
      }
    }, [
      allResults,
      id,
      incomingTexts,
      mode,
      problemText,
      promptText,
      resolvedChatConfig.apiKey,
      resolvedChatConfig.baseUrl,
      resolvedChatConfig.model,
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
            <div className="shrink-0 rounded-lg border border-white/10 bg-bg-dark/45 px-3 py-1.5 text-xs text-text-muted">
              {upstreamCount > 0
                ? `已连接上游文本 ${upstreamCount} 个`
                : '可连接文章节点作为参考上下文'}
            </div>

            <div className="shrink-0 rounded-xl border border-white/10 bg-bg-dark/45 p-2">
              <div className="mb-1.5 text-xs font-medium text-text-dark">工作模式</div>
              <div className="flex flex-wrap items-center gap-1.5">
                {META_PROMPT_MODES.map((nextMode) => (
                  <button
                    key={nextMode}
                    type="button"
                    className={`h-7 rounded-md border px-2.5 text-xs transition-colors ${
                      mode === nextMode
                        ? 'border-accent/60 bg-accent/15 text-text-dark'
                        : 'border-white/12 bg-bg-dark/70 text-text-muted hover:border-white/20 hover:text-text-dark'
                    }`}
                    onClick={(event) => {
                      event.stopPropagation();
                      updateNodeData(id, { mode: nextMode });
                    }}
                  >
                    {META_PROMPT_MODE_LABELS[nextMode]}
                  </button>
                ))}
              </div>
            </div>

            <div className="shrink-0 overflow-hidden rounded-xl border border-white/10 bg-bg-dark/45 p-2">
              <div className="mb-1.5 text-xs font-medium text-text-dark">{PROMPT_LABELS[mode]}</div>
              <textarea
                value={promptText}
                onChange={(event) => updateNodeData(id, { prompt: event.target.value })}
                onMouseDown={(event) => event.stopPropagation()}
                className="nodrag nowheel block h-20 max-h-24 w-full resize-none overflow-auto rounded-lg border border-white/10 bg-bg-dark/70 px-3 py-2 text-xs leading-5 text-text-dark outline-none placeholder:text-text-muted/60"
                placeholder={PROMPT_PLACEHOLDERS[mode]}
              />
            </div>

            {showProblemField ? (
              <div className="shrink-0 overflow-hidden rounded-xl border border-white/10 bg-bg-dark/45 p-2">
                <div className="mb-1.5 text-xs font-medium text-text-dark">
                  {PROBLEM_FIELD_LABELS[mode]}
                </div>
                <textarea
                  value={problemText}
                  onChange={(event) =>
                    updateNodeData(id, { problemDescription: event.target.value })
                  }
                  onMouseDown={(event) => event.stopPropagation()}
                  className="nodrag nowheel block h-14 max-h-16 w-full resize-none overflow-auto rounded-lg border border-white/10 bg-bg-dark/70 px-3 py-2 text-xs leading-5 text-text-dark outline-none placeholder:text-text-muted/60"
                  placeholder={PROBLEM_FIELD_PLACEHOLDERS[mode]}
                />
              </div>
            ) : null}

            <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-white/10 bg-bg-dark/45 p-2">
              <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
                <div className="text-xs font-medium text-text-dark">输出结果</div>
                <div className="text-[11px] text-text-muted">
                  {resultText.trim() ? '已生成' : '等待生成'}
                </div>
              </div>
              <textarea
                value={resultText}
                onChange={(event) =>
                  updateNodeData(id, {
                    results: { ...allResults, [mode]: event.target.value },
                  })
                }
                onMouseDown={(event) => event.stopPropagation()}
                className="nodrag nowheel min-h-0 flex-1 resize-none rounded-lg border border-white/10 bg-bg-dark/70 px-3 py-2 text-xs leading-5 text-text-dark outline-none placeholder:text-text-muted/60"
                placeholder="这里会显示 AI 生成的提示词结果。"
              />
            </div>

            {error ? <div className="shrink-0 text-xs text-red-400">{error}</div> : null}

            <div className="mt-auto shrink-0 rounded-xl border border-[rgba(0,0,0,0.06)] bg-surface/50 p-2 shadow-[0_2px_12px_rgba(0,0,0,0.04)] backdrop-blur-md transition-all duration-300 hover:bg-surface/80 dark:border-[rgba(255,255,255,0.06)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <UiSelect
                    value={selectedModel.id}
                    className={`w-[160px] ${NODE_CONTROL_CHIP_CLASS}`}
                    onMouseDown={(event) => event.stopPropagation()}
                    onChange={(event) => updateNodeData(id, { model: event.target.value })}
                  >
                    {chatModels.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.displayName}
                      </option>
                    ))}
                  </UiSelect>
                  <div className="truncate text-[11px] text-text-muted">
                    {META_PROMPT_MODE_LABELS[mode]}
                  </div>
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
                  {isGenerating ? '生成中...' : META_PROMPT_MODE_LABELS[mode]}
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

MetaPromptNode.displayName = 'MetaPromptNode';
