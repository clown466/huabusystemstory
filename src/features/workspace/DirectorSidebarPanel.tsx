import { useState, useCallback, useMemo } from 'react';
import { BookOpen, Clapperboard, MonitorPlay, Sparkles, ChevronLeft, Play, AlertCircle, Maximize } from 'lucide-react';
import { useReactFlow } from '@xyflow/react';

import { useCanvasStore } from '@/stores/canvasStore';
import { CANVAS_NODE_TYPES } from '@/features/canvas/domain/canvasNodes';
import { useSettingsStore } from '@/stores/settingsStore';
import { listChatModels, getChatModel } from '@/features/canvas/models';
import { resolveStoryboardPlanChatConfig } from '@/features/canvas/application/storyboardPlanning';
import { canvasAiGateway } from '@/features/canvas/application/canvasServices';
import { resolveErrorContent } from '@/features/canvas/application/errorDialog';
import { useDirectorStore } from '@/stores/directorStore';
import { 
  getSkillsByType, 
  type DirectorSkillType, 
  getDirectorSkill 
} from '@/features/canvas/application/directorSkills';

const CATEGORY_META: Record<DirectorSkillType, { title: string; icon: any; color: string; bg: string; hoverClass: string; desc: string }> = {
  storyboard: { title: '导演分镜生成', icon: BookOpen, color: 'text-primary', bg: 'bg-primary/10', hoverClass: 'hover:border-primary hover:bg-primary/5', desc: '将剧本转化为逐镜头分镜' },
  visual: { title: '画面设计 / 提示词', icon: Clapperboard, color: 'text-[rgb(16,185,129)]', bg: 'bg-[rgb(16,185,129)]/10', hoverClass: 'hover:border-[rgb(16,185,129)] hover:bg-[rgb(16,185,129)]/5', desc: '生成图生图/文生图 Prompt' },
  sequence: { title: '镜头序列设计', icon: Sparkles, color: 'text-[rgb(245,158,11)]', bg: 'bg-[rgb(245,158,11)]/10', hoverClass: 'hover:border-[rgb(245,158,11)] hover:bg-[rgb(245,158,11)]/5', desc: '设计动作、对话等专门序列' },
  rhythm: { title: '竖屏节奏优化', icon: MonitorPlay, color: 'text-[rgb(99,102,241)]', bg: 'bg-[rgb(99,102,241)]/10', hoverClass: 'hover:border-[rgb(99,102,241)] hover:bg-[rgb(99,102,241)]/5', desc: '短剧留存节奏、黄金3秒打磨' },
};

export function DirectorSidebarPanel() {
  const activeCategory = useDirectorStore(s => s.activeCategory);
  const setActiveCategory = useDirectorStore(s => s.setActiveCategory);
  const novelText = useDirectorStore(s => s.novelText);
  const setNovelText = useDirectorStore(s => s.setNovelText);
  const activeSkillId = useDirectorStore(s => s.activeSkillId);
  const setActiveSkillId = useDirectorStore(s => s.setActiveSkillId);
  const selectedModelId = useDirectorStore(s => s.selectedModelId);
  const setSelectedModelId = useDirectorStore(s => s.setSelectedModelId);

  const resultTexts = useDirectorStore(s => s.resultTexts);
  const setResultTextStore = useDirectorStore(s => s.setResultText);

  // We still use local state for active generation status / transient errors
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Derived result text for current skill
  const resultText = resultTexts[activeSkillId] || '';
  const setResultText = useCallback((text: string) => {
    setResultTextStore(activeSkillId, text);
  }, [activeSkillId, setResultTextStore]);
  const addNode = useCanvasStore((state) => state.addNode);
  const { screenToFlowPosition } = useReactFlow();

  const chatGlobalApiKey = useSettingsStore((state) => state.chatGlobalApiKey);
  const chatGlobalBaseUrl = useSettingsStore((state) => state.chatGlobalBaseUrl);
  const chatModelConfigs = useSettingsStore((state) => state.chatModelConfigs);

  const chatModels = useMemo(() => listChatModels(), []);
  const availableSkills = useMemo(() => activeCategory ? getSkillsByType(activeCategory) : [], [activeCategory]);

  const handleSelectCategory = useCallback((cat: DirectorSkillType) => {
    const skills = getSkillsByType(cat);
    setActiveCategory(cat);
    setActiveSkillId(skills[0].id);
    setError(null);
  }, [setActiveCategory, setActiveSkillId]);

  const handleBack = useCallback(() => {
    setActiveCategory(null);
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!novelText.trim()) {
      setError('请输入小说/剧本原文内容');
      return;
    }
    const skill = getDirectorSkill(activeSkillId);
    if (!skill) return;

    const selectedModel = getChatModel(selectedModelId);
    const resolvedChatConfig = resolveStoryboardPlanChatConfig({
      globalApiKey: chatGlobalApiKey,
      globalBaseUrl: chatGlobalBaseUrl,
      apiKey: chatModelConfigs[selectedModel.id]?.apiKey,
      baseUrl: chatModelConfigs[selectedModel.id]?.baseUrl,
      model: chatModelConfigs[selectedModel.id]?.modelId || selectedModel.defaultModelId,
    });

    if (!resolvedChatConfig.apiKey) {
      setError('请先在应用设置中配置所选 Chat 模型的 API Key');
      return;
    }

    setError(null);
    setIsGenerating(true);
    setResultText('');

    try {
      const prompt = `当前任务：${skill.name}\n\n请严格按系统提示词（Skill规范）执行设计。\n\n相关输入文本如下：\n【上游文本 1】\n${novelText.trim()}`;
      
      const generated = await canvasAiGateway.generateChatText({
        prompt: prompt,
        systemPrompt: skill.getSystemPrompt(),
        apiKey: resolvedChatConfig.apiKey,
        baseUrl: resolvedChatConfig.baseUrl,
        model: resolvedChatConfig.model,
      });

      setResultText(generated);
    } catch (err) {
      const resolvedError = resolveErrorContent(err, '生成失败');
      setError(resolvedError.message);
    } finally {
      setIsGenerating(false);
    }
  }, [novelText, activeSkillId, selectedModelId, chatGlobalApiKey, chatGlobalBaseUrl, chatModelConfigs]);

  const handlePushToCanvas = useCallback(() => {
    if (!resultText) return;
    
    // Spawn in the middle of current view
    const viewCenter = screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    });

    addNode(
      CANVAS_NODE_TYPES.tableEditor,
      { x: viewCenter.x - 200, y: viewCenter.y - 200 },
      { text: resultText, activeMode: 'table' }
    );
  }, [resultText, addNode, screenToFlowPosition]);

  // ==========================================================================
  // VIEW: LIST
  // ==========================================================================
  if (!activeCategory) {
    const categories: DirectorSkillType[] = ['storyboard', 'visual', 'sequence', 'rhythm'];
    return (
      <div className="flex flex-col h-auto">
        <div className="mb-6">
          <label className="text-sm font-semibold text-text-dark mb-2 block">
            输入原文
          </label>
          <textarea
            value={novelText}
            onChange={(e) => setNovelText(e.target.value)}
            placeholder="在此粘贴小说或剧本内容，进入具体工作流时将带入..."
            className="ui-scrollbar w-full h-32 resize-none rounded-md border border-[rgba(0,0,0,0.1)] dark:border-[rgba(255,255,255,0.1)] bg-bg p-3 text-sm text-text placeholder:text-text-muted/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
          />
        </div>

        <div className="text-sm font-semibold text-text-dark mb-3">
          选择导演工作流
        </div>

        <div className="grid grid-cols-1 gap-3 pb-4">
          {categories.map((cat) => {
            const meta = CATEGORY_META[cat];
            const Icon = meta.icon;
            return (
              <button
                key={cat}
                onClick={() => handleSelectCategory(cat)}
                className={`flex items-center gap-3 rounded-lg border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.04)] bg-surface p-3 text-left transition-all group ${meta.hoverClass}`}
              >
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${meta.bg} ${meta.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium text-text transition-colors group-hover:text-primary">{meta.title}</div>
                  <div className="text-[11px] text-text-muted mt-0.5">{meta.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW: WORKFLOW
  // ==========================================================================
  const meta = CATEGORY_META[activeCategory];
  const Icon = meta.icon;

  return (
    <div className="flex flex-col h-full min-h-[500px]">
      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={handleBack}
          className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-surface-dark transition-colors"
          title="返回列表"
        >
          <ChevronLeft className="h-4 w-4 text-text-muted" />
        </button>
        <div className={`flex h-6 w-6 items-center justify-center rounded-md ${meta.bg} ${meta.color}`}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="text-sm font-semibold text-text-dark">{meta.title}</div>
      </div>

      <div className="flex-1 flex flex-col gap-4">
        {/* Settings */}
        <div className="flex items-center gap-2">
          <select
            value={activeSkillId}
            onChange={(e) => setActiveSkillId(e.target.value)}
            className="flex-1 h-8 rounded-md border border-[rgba(0,0,0,0.1)] dark:border-[rgba(255,255,255,0.1)] bg-bg px-2 text-xs text-text focus:outline-none focus:border-primary"
          >
            {availableSkills.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <select
            value={selectedModelId}
            onChange={(e) => setSelectedModelId(e.target.value)}
            className="w-28 h-8 rounded-md border border-[rgba(0,0,0,0.1)] dark:border-[rgba(255,255,255,0.1)] bg-bg px-2 text-xs text-text focus:outline-none focus:border-primary"
          >
            {chatModels.map((m) => (
              <option key={m.id} value={m.id}>{m.displayName}</option>
            ))}
          </select>
        </div>

        {/* Action button */}
        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className={`flex items-center justify-center gap-2 h-9 rounded-md text-sm font-medium transition-all ${
            isGenerating 
              ? 'bg-primary/50 text-white cursor-not-allowed' 
              : 'bg-primary text-white hover:bg-primary/90 shadow-sm hover:shadow-md'
          }`}
        >
          {isGenerating ? (
            <div className="h-4 w-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
          {isGenerating ? '正在执行技能...' : '执行生成'}
        </button>

        {error && (
          <div className="flex items-start gap-2 rounded-md bg-red-500/10 p-2.5 text-xs text-red-500 dark:text-red-400">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="break-all">{error}</div>
          </div>
        )}

        {/* Original Text Input (collapsible or minified?) */}
        <div className="flex flex-col">
          <label className="text-xs font-semibold text-text-dark mb-1 block">
            输入原文
          </label>
          <textarea
            value={novelText}
            onChange={(e) => setNovelText(e.target.value)}
            className="ui-scrollbar w-full h-24 resize-none rounded-md border border-[rgba(0,0,0,0.1)] dark:border-[rgba(255,255,255,0.1)] bg-bg p-2 text-xs text-text placeholder:text-text-muted/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
          />
        </div>

        {/* Action Result */}
        <div className="flex flex-col flex-1 h-full min-h-[200px]">
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-text-dark block">
              生成结果
            </label>
            {resultText && (
              <button
                onClick={handlePushToCanvas}
                className="text-[11px] text-primary hover:text-[rgb(21,94,239)] flex items-center gap-1 transition-colors bg-primary/10 hover:bg-primary/20 px-2 py-0.5 rounded-sm"
                title="将文本发送到画布的节点中，并在新节点编辑"
              >
                <Maximize className="h-3 w-3" />
                推送到画布
              </button>
            )}
          </div>
          <textarea
            value={resultText}
            onChange={(e) => setResultText(e.target.value)}
            readOnly={isGenerating}
            placeholder={isGenerating ? "生成中..." : "点击“执行生成”后，此处将显示工作流输出结果..."}
            className="ui-scrollbar w-full flex-1 flex-grow resize-none rounded-md border border-[rgba(0,0,0,0.1)] dark:border-[rgba(255,255,255,0.1)] bg-surface p-3 text-[13px] leading-relaxed text-text placeholder:text-text-muted/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors h-full"
          />
        </div>
      </div>
    </div>
  );
}
