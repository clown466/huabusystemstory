import { memo, useCallback, useMemo, useState, useEffect } from 'react';
import { Handle, Position, useUpdateNodeInternals, type NodeProps } from '@xyflow/react';
import { Sparkles } from 'lucide-react';

import { UiButton, UiSelect } from '@/components/ui';
import { DIRECTOR_SKILLS, getDirectorSkill } from '@/features/canvas/application/directorSkills';
import { canvasAiGateway, graphTextResolver } from '@/features/canvas/application/canvasServices';
import { resolveErrorContent, showErrorDialog } from '@/features/canvas/application/errorDialog';
import { resolveStoryboardPlanChatConfig } from '@/features/canvas/application/storyboardPlanning';
import {
  CANVAS_NODE_TYPES,
  type DirectorOrchestratorNodeData,
} from '@/features/canvas/domain/canvasNodes';
import { resolveNodeDisplayName } from '@/features/canvas/domain/nodeDisplay';
import { DEFAULT_CHAT_MODEL_ID, getChatModel, listChatModels } from '@/features/canvas/models';
import { NodeHeader, NODE_HEADER_FLOATING_POSITION_CLASS } from '@/features/canvas/ui/NodeHeader';
import { ALL_EDGES, NodeResizeHandle } from '@/features/canvas/ui/NodeResizeHandle';
import {
  NODE_CONTROL_CHIP_CLASS,
  NODE_CONTROL_ICON_CLASS,
  NODE_CONTROL_PRIMARY_BUTTON_CLASS,
} from '@/features/canvas/ui/nodeControlStyles';
import { useCanvasStore } from '@/stores/canvasStore';
import { useSettingsStore } from '@/stores/settingsStore';

type DirectorOrchestratorNodeProps = NodeProps & {
  id: string;
  data: DirectorOrchestratorNodeData;
  selected?: boolean;
};

const DEFAULT_WIDTH = 560;
const DEFAULT_HEIGHT = 640;
const MIN_WIDTH = 440;
const MIN_HEIGHT = 520;
const MAX_WIDTH = 1280;
const MAX_HEIGHT = 1800;

function buildUserPrompt(skillName: string, upstreamTexts: string[]): string {
  const sections = upstreamTexts.map(
    (text, index) => '\u3010\u4E0A\u6E38\u6587\u672C ' + (index + 1) + '\u3011\n' + text.trim()
  );
  return '\u5F53\u524D\u4EFB\u52A1\uFF1A' + skillName + '\n\n\u8BF7\u4E25\u683C\u6309\u7CFB\u7EDF\u63D0\u793A\u8BCD\uFF08Skill\u89C4\u8303\uFF09\u6267\u884C\u8BBE\u8BA1\u3002\n\n\u76F8\u5173\u8F93\u5165\u6587\u672C\u5982\u4E0B\uFF1A\n' + sections.join('\n\n');
}

export const DirectorOrchestratorNode = memo(
  ({ id, data, selected, width, height }: DirectorOrchestratorNodeProps) => {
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
      () => resolveNodeDisplayName(CANVAS_NODE_TYPES.directorOrchestrator, data),
      [data]
    );
    const activeSkillId = typeof data.activeSkillId === 'string' ? data.activeSkillId : 'skill-storyboard-core';
    const activeSkill = getDirectorSkill(activeSkillId);
    const result = typeof data.result === 'string' ? data.result : '';
    const isGenerating = Boolean(data.isGenerating);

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
        const message = '\u8BF7\u5148\u8FDE\u63A5\u5C0F\u8BF4/\u5267\u672C\u8282\u70B9\u7B49\u4E0A\u6E38\u6587\u672C\u8F93\u5165';
        setError(message);
        await showErrorDialog(message, '\u9519\u8BEF');
        return;
      }

      if (!resolvedChatConfig.apiKey) {
        const message = '\u8BF7\u5148\u5728\u8BBE\u7F6E\u91CC\u914D\u7F6E Chat \u6A21\u578B\u5BC6\u94A5';
        setError(message);
        await showErrorDialog(message, '\u9519\u8BEF');
        return;
      }

      setError(null);
      updateNodeData(id, {
        isGenerating: true,
        generationStartedAt: Date.now(),
        generationDurationMs: 90000,
      });

      try {
        const generated = await canvasAiGateway.generateChatText({
          prompt: buildUserPrompt(activeSkill.name, incomingTexts),
          systemPrompt: activeSkill.getSystemPrompt(),
          apiKey: resolvedChatConfig.apiKey,
          baseUrl: resolvedChatConfig.baseUrl,
          model: resolvedChatConfig.model,
        });

        updateNodeData(id, {
          result: generated,
          isGenerating: false,
          generationStartedAt: null,
        });
      } catch (generationError) {
        const resolvedError = resolveErrorContent(generationError, activeSkill.name + ' \u751F\u6210\u5931\u8D25');
        setError(resolvedError.message);
        updateNodeData(id, {
          isGenerating: false,
          generationStartedAt: null,
        });
        await showErrorDialog(resolvedError.message, '\u9519\u8BEF', resolvedError.details);
      }
    }, [id, incomingTexts, activeSkill, resolvedChatConfig, updateNodeData]);

    useEffect(() => {
      updateNodeInternals(id);
    }, [id, resolvedHeight, resolvedWidth, updateNodeInternals]);

    const containerClass = [
      'flex flex-col rounded-xl border bg-surface-dark/90 shadow-2xl backdrop-blur-md transition-shadow',
      selected ? 'border-accent ring-2 ring-accent/20 shadow-accent/10' : 'border-white/10',
      isGenerating ? 'ring-2 ring-accent/30' : '',
    ].join(' ');

    const skillSelectClass = 'flex-1 ' + NODE_CONTROL_CHIP_CLASS;
    const modelSelectClass = 'w-[160px] ' + NODE_CONTROL_CHIP_CLASS;
    const generateBtnClass = 'shrink-0 ' + NODE_CONTROL_PRIMARY_BUTTON_CLASS;

    return (
      <div
        className={containerClass}
        style={{ width: resolvedWidth, height: resolvedHeight }}
        onClick={() => setSelectedNode(id)}
      >
        <NodeHeader
          className={NODE_HEADER_FLOATING_POSITION_CLASS}
          icon={<Sparkles className="h-4 w-4" />}
          titleText={resolvedTitle}
          editable
          onTitleChange={(nextTitle) => updateNodeData(id, { displayName: nextTitle })}
        />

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

        <div className="flex flex-1 flex-col overflow-hidden p-4 pt-3">
          <div className="shrink-0 space-y-3">
            <div className="flex items-center gap-2">
              <UiSelect
                value={activeSkillId}
                className={skillSelectClass}
                onMouseDown={(event) => event.stopPropagation()}
                onChange={(event) => updateNodeData(id, { activeSkillId: event.target.value })}
              >
                {DIRECTOR_SKILLS.map((skill) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.name}
                  </option>
                ))}
              </UiSelect>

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

            {activeSkill.description && (
              <div className="rounded-lg border border-white/10 bg-bg-dark/45 px-3 py-1.5 text-xs text-text-muted">
                {activeSkill.description}
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-1 flex-col overflow-hidden">
            <div className="flex items-center justify-between py-1 shrink-0">
              <span className={NODE_CONTROL_CHIP_CLASS}>
                <Sparkles className={NODE_CONTROL_ICON_CLASS} />
                {upstreamCount} {'\u4E2A\u4E0A\u6E38\u8F93\u5165'}
              </span>
              <UiButton
                variant="primary"
                size="sm"
                disabled={isGenerating}
                className={generateBtnClass}
                onClick={handleGenerate}
              >
                {isGenerating ? '\u751F\u6210\u4E2D...' : '\u8FD0\u884C\u6280\u80FD'}
              </UiButton>
            </div>
            <textarea
              value={result}
              onChange={(e) => updateNodeData(id, { result: e.target.value })}
              placeholder={'\u6280\u80FD\u8FD0\u884C\u7ED3\u679C\u5C06\u663E\u793A\u5728\u6B64\u3002\u53EF\u624B\u52A8\u7F16\u8F91\u3002'}
              className="ui-scrollbar mt-1 w-full flex-1 resize-none rounded-lg border border-white/10 bg-bg-dark/45 p-3 text-sm text-text-dark placeholder:text-text-muted/50 focus:border-accent focus:outline-none transition-colors"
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
