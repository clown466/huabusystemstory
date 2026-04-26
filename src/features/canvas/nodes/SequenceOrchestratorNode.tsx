import { memo, useCallback, useMemo, useState, useEffect } from 'react';
import { Handle, Position, useUpdateNodeInternals, type NodeProps } from '@xyflow/react';
import { Sparkles, Network } from 'lucide-react';

import { UiSelect } from '@/components/ui';
import { getDirectorSkill } from '@/features/canvas/application/directorSkills';
import { canvasAiGateway, graphTextResolver } from '@/features/canvas/application/canvasServices';
import { resolveErrorContent, showErrorDialog } from '@/features/canvas/application/errorDialog';
import { resolveStoryboardPlanChatConfig } from '@/features/canvas/application/storyboardPlanning';
import {
    CANVAS_NODE_TYPES,
    type SequenceOrchestratorNodeData,
} from '@/features/canvas/domain/canvasNodes';
import { resolveNodeDisplayName } from '@/features/canvas/domain/nodeDisplay';
import { DEFAULT_CHAT_MODEL_ID, getChatModel, listChatModels } from '@/features/canvas/models';
import { NodeHeader, NODE_HEADER_FLOATING_POSITION_CLASS } from '@/features/canvas/ui/NodeHeader';
import { ALL_EDGES, NodeResizeHandle } from '@/features/canvas/ui/NodeResizeHandle';
import {
    NODE_CONTROL_CHIP_CLASS,
    NODE_CONTROL_ICON_CLASS,
} from '@/features/canvas/ui/nodeControlStyles';
import { useCanvasStore } from '@/stores/canvasStore';
import { useSettingsStore } from '@/stores/settingsStore';

type SequenceOrchestratorNodeProps = NodeProps & {
    id: string;
    data: SequenceOrchestratorNodeData;
    selected?: boolean;
};

const DEFAULT_WIDTH = 560;
const DEFAULT_HEIGHT = 640;
const MIN_WIDTH = 440;
const MIN_HEIGHT = 520;
const MAX_WIDTH = 1280;
const MAX_HEIGHT = 1800;

const CLASSIFIER_PROMPT = `你是一个专业的影视镜头分析系统。你的任务是根据传入的【Markdown分镜表格草案】，分析每一行或每一个连续剧情段落，并为它们分配“最适合的镜头序列设计 Skill”。

可选的 Skill 列表如下（你只能输出这里包含的 id）：
- skill-seq-action：动作戏序列设计（激烈动作、打斗、追逐等）
- skill-seq-dialogue：对话戏序列设计（两人或多人间的对话沟通等）
- skill-seq-suspense：悬疑惊悚序列设计（环境黑暗、氛围惊悚、压抑等）
- skill-seq-emotional：情绪爆发序列设计（爆发哭泣、怒吼、情绪高潮等）
- skill-seq-fantasy：奇幻大场面序列设计（魔法、异能、宏大场景展现等）
- skill-seq-daily：日常氛围序列设计（平淡日常、过渡场景、生活碎片等）
- skill-seq-inner：内心独白序列设计（个人回忆、心理活动、无声对白等）
- skill-seq-montage：蒙太奇序列设计（跨越时间的几个快速闪回或切片剪辑等）

你需要仔细阅读原文，分析行号或者连续情节，然后返回一个 JSON 数组。
注意！不要在 JSON 以外包裹任何回答、提示信或 Markdown 代码块符。直接输出 JSON 数组本身。

示例输出结构：
[
  { "startLine": 1, "endLine": 4, "skillId": "skill-seq-dialogue", "reason": "两人在会议室交谈" },
  { "startLine": 5, "endLine": 8, "skillId": "skill-seq-action", "reason": "突然破窗进入刺客展开近战" }
]
`;

export const SequenceOrchestratorNode = memo(
    ({ id, data, selected, width, height }: SequenceOrchestratorNodeProps) => {
        const updateNodeInternals = useUpdateNodeInternals();
        const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);
        const updateNodeData = useCanvasStore((state) => state.updateNodeData);
        const nodes = useCanvasStore((state) => state.nodes);
        const edges = useCanvasStore((state) => state.edges);
        const chatGlobalApiKey = useSettingsStore((state) => state.chatGlobalApiKey);
        const chatGlobalBaseUrl = useSettingsStore((state) => state.chatGlobalBaseUrl);
        const chatModelConfigs = useSettingsStore((state) => state.chatModelConfigs);

        const [error, setError] = useState<string | null>(null);

        const resolvedTitle = useMemo(
            () => resolveNodeDisplayName(CANVAS_NODE_TYPES.sequenceOrchestrator, data),
            [data]
        );

        const result = typeof data.result === 'string' ? data.result : '';
        const isGenerating = Boolean(data.isGenerating);
        const statusText = data.generationStatusText || '准备就绪';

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

        const incomingTexts = useMemo(
            () => graphTextResolver.collectInputTexts(id, nodes, edges),
            [edges, id, nodes]
        );
        const upstreamCount = incomingTexts.length;

        const resolvedWidth = Math.max(MIN_WIDTH, Math.round(width ?? DEFAULT_WIDTH));
        const resolvedHeight = Math.max(MIN_HEIGHT, Math.round(height ?? DEFAULT_HEIGHT));

        const handleGenerate = useCallback(async () => {
            if (incomingTexts.length === 0) {
                const message = '请先连接小说/剧本节点等上游文本输入';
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
                generationDurationMs: 90000,
                generationStatusText: '阶段 1: 正在智能诊断提取分境行数和最佳技能映射...',
                result: '',
            });

            try {
                const fullSourceText = incomingTexts.join('\n\n');

                // Phase 1: Call Model for Classification
                const classificationResponse = await canvasAiGateway.generateChatText({
                    prompt: `请严格按照系统要求，分析以下 Markdown 表格分镜文本，将其分拆为多个镜头段落，并分配最佳的序列设计。\n\n【输入文本】\n${fullSourceText}`,
                    systemPrompt: CLASSIFIER_PROMPT,
                    apiKey: resolvedChatConfig.apiKey,
                    baseUrl: resolvedChatConfig.baseUrl,
                    model: resolvedChatConfig.model,
                });

                let segments: { startLine: number, endLine: number, skillId: string, reason: string }[] = [];
                try {
                    // Clean up backticks in case model wrapper injected markdown json tags
                    const rawJsonStr = classificationResponse.replace(/```(json)?/gi, '').trim();
                    segments = JSON.parse(rawJsonStr);
                    if (!Array.isArray(segments)) throw new Error("Output is not array");
                } catch (parseErr) {
                    throw new Error("AI大模型返回的切分片段无法解析为 JSON，请重试。" + parseErr);
                }

                updateNodeData(id, {
                    generationStatusText: `阶段 2: 诊断完成，被分为 ${segments.length} 个片段，准备并发执行具体技能生成...`,
                });

                const lines = fullSourceText.split('\n');

                // Phase 2: Parallel execution
                const tasks = segments.map(async (segment) => {
                    // 1-indexed to 0-indexed slice
                    // Usually markdown tables have header in lines 0, 1. But AI might return table contents starting from 2.
                    const segmentLines = lines.slice(Math.max(0, segment.startLine - 1), segment.endLine);
                    const subtext = segmentLines.join('\n');
                    const matchedSkill = getDirectorSkill(segment.skillId);

                    if (!matchedSkill) {
                        return `【${segment.skillId}】(由于未找到对应技能跳过)\n${subtext}\n`;
                    }

                    const subResult = await canvasAiGateway.generateChatText({
                        prompt: `当前任务：${matchedSkill.name}\n\n你被分发了一段需要以特定序列技能进行转化重写的分镜片段。原因是：${segment.reason}\n\n请严格按系统提示词（Skill规范）执行设计。如果输入包含表头，请将其重新整合。\n\n相关输入文本如下：\n【待处理分镜段落】\n${subtext}`,
                        systemPrompt: matchedSkill.getSystemPrompt(),
                        apiKey: resolvedChatConfig.apiKey,
                        baseUrl: resolvedChatConfig.baseUrl,
                        model: resolvedChatConfig.model,
                    });

                    return `### 片段: ${segment.startLine}-${segment.endLine} (使用技能: ${matchedSkill.name})\n> 匹配原因：${segment.reason}\n\n${subResult}`;
                });

                const allResults = await Promise.all(tasks);
                const finalCompiledText = allResults.join('\n\n---\n\n');

                updateNodeData(id, {
                    result: finalCompiledText,
                    isGenerating: false,
                    generationStartedAt: null,
                    generationStatusText: '生成完成',
                });
            } catch (generationError) {
                const resolvedError = resolveErrorContent(generationError, '序列编排节点生成失败');
                setError(resolvedError.message);
                updateNodeData(id, {
                    isGenerating: false,
                    generationStartedAt: null,
                    generationStatusText: '生成中止，发生错误',
                });
                await showErrorDialog(resolvedError.message, '错误', resolvedError.details);
            }
        }, [id, incomingTexts, resolvedChatConfig, updateNodeData]);

        useEffect(() => {
            updateNodeInternals(id);
        }, [id, resolvedHeight, resolvedWidth, updateNodeInternals]);

        const containerClass = [
            'flex flex-col rounded-xl border bg-surface-dark/90 shadow-2xl backdrop-blur-md transition-shadow',
            selected ? 'border-[rgb(245,158,11)] ring-2 ring-[rgb(245,158,11)]/20 shadow-[rgb(245,158,11)]/10' : 'border-white/10',
            isGenerating ? 'ring-2 ring-[rgb(245,158,11)]/30' : '',
        ].join(' ');

        const modelSelectClass = 'w-full ' + NODE_CONTROL_CHIP_CLASS;
        const generateBtnClass = 'shrink-0 px-4 h-8 select-none whitespace-nowrap rounded-md text-xs font-semibold ring-[rgba(0,0,0,0.4)] transition-all flex items-center justify-center border-none shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] bg-[rgb(245,158,11)] text-white hover:bg-[rgb(217,119,6)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50';

        return (
            <div
                className={containerClass}
                style={{ width: resolvedWidth, height: resolvedHeight }}
                onClick={() => setSelectedNode(id)}
            >
                <NodeHeader
                    className={NODE_HEADER_FLOATING_POSITION_CLASS}
                    icon={<Network className="h-4 w-4 text-[rgb(245,158,11)]" />}
                    titleText={resolvedTitle}
                    editable
                    onTitleChange={(nextTitle) => updateNodeData(id, { displayName: nextTitle })}
                />

                <Handle
                    type="target"
                    id="target"
                    position={Position.Left}
                    className="!-left-1.5 !h-3.5 !w-3.5 !border-2 !border-surface-dark !bg-[rgb(245,158,11)] transition-transform hover:!scale-125"
                />
                <Handle
                    type="source"
                    id="source"
                    position={Position.Right}
                    className="!-right-1.5 !h-3.5 !w-3.5 !border-2 !border-surface-dark !bg-[rgb(245,158,11)] transition-transform hover:!scale-125"
                />

                <div className="flex flex-1 flex-col overflow-hidden p-4 pt-3">
                    <div className="shrink-0 space-y-3">
                        <div className="flex flex-col gap-2">
                            <div className="text-xs font-medium text-text-muted mt-2">序列大模型及解析器：</div>
                            <UiSelect
                                value={selectedModelId}
                                className={modelSelectClass}
                                onMouseDown={(event) => event.stopPropagation()}
                                onChange={(event) => updateNodeData(id, { model: event.target.value })}
                            >
                                {chatModels.map((model) => (
                                    <option key={model.id} value={model.id}>
                                        {model.displayName}
                                    </option>
                                ))}
                            </UiSelect>
                        </div>

                        <div className="rounded-lg border border-[rgb(245,158,11)]/20 bg-[rgb(245,158,11)]/10 px-3 py-1.5 text-[11px] leading-relaxed text-text">
                            本节点会整体读取上游的分镜表格，利用选定的大模型进行自动诊断和切片，并在后台并发分发给所归属的具体序列处理系统进行处理。最后将结果重新拼接展现。
                        </div>
                    </div>

                    <div className="mt-3 flex flex-1 flex-col overflow-hidden">
                        <div className="flex items-center justify-between py-1 shrink-0">
                            <span className={NODE_CONTROL_CHIP_CLASS}>
                                <Sparkles className={NODE_CONTROL_ICON_CLASS} />
                                {upstreamCount} 个上游输入
                            </span>
                            <button
                                disabled={isGenerating}
                                className={generateBtnClass}
                                onClick={handleGenerate}
                            >
                                {isGenerating ? statusText : '智能一键切片与生成'}
                            </button>
                        </div>
                        {isGenerating && (
                            <div className="my-1 shrink-0 text-[10px] text-primary animate-pulse">{statusText}</div>
                        )}
                        <textarea
                            value={result}
                            onChange={(e) => updateNodeData(id, { result: e.target.value })}
                            placeholder={'智能序列编排结果将显示在此。可手动编辑。'}
                            className="ui-scrollbar mt-1 w-full flex-1 resize-none rounded-lg border border-[rgb(245,158,11)]/20 bg-bg-dark/45 p-3 text-sm text-text-dark placeholder:text-text-muted/50 focus:border-[rgb(245,158,11)] focus:outline-none transition-colors"
                            onMouseDown={(event) => event.stopPropagation()}
                        />
                    </div>

                    {error && (
                        <div className="mt-2 shrink-0 text-xs text-red-400">{error}</div>
                    )}
                </div>

                <NodeResizeHandle
                    minWidth={MIN_WIDTH}
                    minHeight={MIN_HEIGHT}
                    maxWidth={MAX_WIDTH}
                    maxHeight={MAX_HEIGHT}
                    positions={ALL_EDGES}
                />
            </div>
        );
    }
);
