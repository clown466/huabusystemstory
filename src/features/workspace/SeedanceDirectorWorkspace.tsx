import { useState, useMemo, useCallback } from 'react';
import { useSeedanceStore } from '@/stores/seedanceStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { UiButton, UiTextAreaField, UiSelect } from '@/components/ui';
import { canvasAiGateway } from '@/features/canvas/application/canvasServices';
import { resolveStoryboardPlanChatConfig } from '@/features/canvas/application/storyboardPlanning';
import { DEFAULT_CHAT_MODEL_ID, getChatModel, listChatModels } from '@/features/canvas/models';
import { showErrorDialog } from '@/features/canvas/application/errorDialog';
import { SEEDANCE_DICTIONARY_PROMPT, SEEDANCE_UNITS_PROMPT } from './seedancePrompts';

export function SeedanceDirectorWorkspace() {
    const {
        sourceScript,
        visualDictionary,
        audiovisualUnits,
        setSourceScript,
        setVisualDictionary,
        setAudiovisualUnits,
        isGeneratingDictionary,
        isGeneratingUnits,
        setIsGeneratingDictionary,
        setIsGeneratingUnits,
    } = useSeedanceStore();

    const chatGlobalApiKey = useSettingsStore((state) => state.chatGlobalApiKey);
    const chatGlobalBaseUrl = useSettingsStore((state) => state.chatGlobalBaseUrl);
    const chatModelConfigs = useSettingsStore((state) => state.chatModelConfigs);

    const [selectedModelId, setSelectedModelId] = useState(DEFAULT_CHAT_MODEL_ID);
    const chatModels = useMemo(() => listChatModels(), []);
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

    const handleGenerateDictionary = useCallback(async () => {
        if (!sourceScript.trim()) {
            await showErrorDialog('请先输入完整剧本原文', '错误');
            return;
        }
        if (!resolvedChatConfig.apiKey) {
            await showErrorDialog('请先在设置中配置 Chat 模型密钥', '错误');
            return;
        }

        setIsGeneratingDictionary(true);
        setVisualDictionary('阶段一：正在进行深层解析并提取视觉字典大纲，请稍候...');

        try {
            const response = await canvasAiGateway.generateChatText({
                prompt: `【完整剧本】\n${sourceScript}`,
                systemPrompt: SEEDANCE_DICTIONARY_PROMPT,
                apiKey: resolvedChatConfig.apiKey,
                baseUrl: resolvedChatConfig.baseUrl,
                model: resolvedChatConfig.model,
            });
            setVisualDictionary(response);
        } catch (error) {
            console.error(error);
            setVisualDictionary(`[生成失败]: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
            setIsGeneratingDictionary(false);
        }
    }, [sourceScript, resolvedChatConfig, setIsGeneratingDictionary, setVisualDictionary]);

    const handleGenerateUnits = useCallback(async () => {
        if (!sourceScript.trim()) {
            await showErrorDialog('请先输入完整剧本原文', '错误');
            return;
        }
        if (!resolvedChatConfig.apiKey) {
            await showErrorDialog('请先在设置中配置 Chat 模型密钥', '错误');
            return;
        }

        setIsGeneratingUnits(true);
        setAudiovisualUnits('阶段二：正在将剧本与视觉环境结合，自动拆解镜头与视听单元描述提示词，请稍候...');

        try {
            const dictBlock = visualDictionary.trim() ? `\n\n【第一阶段视觉词典】\n${visualDictionary}` : '';
            const response = await canvasAiGateway.generateChatText({
                prompt: `【完整剧本】\n${sourceScript}${dictBlock}`,
                systemPrompt: SEEDANCE_UNITS_PROMPT,
                apiKey: resolvedChatConfig.apiKey,
                baseUrl: resolvedChatConfig.baseUrl,
                model: resolvedChatConfig.model,
            });
            setAudiovisualUnits(response);
        } catch (error) {
            console.error(error);
            setAudiovisualUnits(`[生成失败]: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
            setIsGeneratingUnits(false);
        }
    }, [sourceScript, visualDictionary, resolvedChatConfig, setIsGeneratingUnits, setAudiovisualUnits]);

    return (
        <div className="h-full w-full bg-bg flex flex-col pt-[52px]">
            <div className="flex-none px-6 py-4 flex items-center justify-between border-b border-[rgba(255,255,255,0.05)]">
                <div>
                    <h2 className="text-xl font-semibold text-text-dark">Seedance 视听编排系统</h2>
                    <p className="text-sm text-text-muted mt-1">二分法流程式编排引擎：一次完整剥离出所有剧本设定并转化为时序式精确生图提示词</p>
                </div>
                <div className="flex items-center gap-3 w-64">
                    {/* Model selector */}
                    <div className="flex flex-col w-full">
                        <span className="text-[10px] text-text-muted mb-1 ml-1 uppercase">大模型引擎选择</span>
                        <UiSelect
                            value={selectedModelId}
                            onChange={(e) => setSelectedModelId(e.target.value)}
                        >
                            {chatModels.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.displayName}
                                </option>
                            ))}
                        </UiSelect>
                    </div>
                </div>
            </div>

            <div className="flex-1 flex gap-4 p-4 min-h-0 overflow-hidden">
                {/* Col 1: Source */}
                <div className="flex-1 flex flex-col bg-surface/50 border border-[rgba(255,255,255,0.05)] rounded-xl overflow-hidden min-w-0">
                    <div className="flex-none p-4 border-b border-[rgba(255,255,255,0.05)] bg-surface-dark flex items-center justify-between">
                        <span className="text-sm font-medium text-accent">【一】输入原始全剧情</span>
                    </div>
                    <div className="flex-1 p-4 overflow-hidden flex flex-col min-h-0">
                        <UiTextAreaField
                            value={sourceScript}
                            onChange={(e) => setSourceScript(e.target.value)}
                            disabled={isGeneratingDictionary || isGeneratingUnits}
                            placeholder="请在此粘贴您的整部连贯剧本或长文故事..."
                            className="flex-1 h-full w-full text-text-dark bg-bg-dark/50"
                        />
                    </div>
                </div>

                {/* Col 2: Dictionary */}
                <div className="flex-1 flex flex-col bg-surface/50 border border-[rgba(255,255,255,0.05)] rounded-xl overflow-hidden min-w-0">
                    <div className="flex-none p-4 border-b border-[rgba(255,255,255,0.05)] bg-surface-dark flex items-center justify-between">
                        <span className="text-sm font-medium text-accent">【二】提炼视觉与情绪设定</span>
                        <UiButton
                            variant="primary"
                            size="sm"
                            disabled={isGeneratingDictionary || !sourceScript.trim()}
                            onClick={handleGenerateDictionary}
                        >
                            {isGeneratingDictionary ? '正在提炼要素...' : '提取视觉词典与设定'}
                        </UiButton>
                    </div>
                    <div className="flex-1 p-4 overflow-hidden flex flex-col min-h-0">
                        <UiTextAreaField
                            value={visualDictionary}
                            onChange={(e) => setVisualDictionary(e.target.value)}
                            disabled={isGeneratingDictionary}
                            placeholder="大模型将为您剥离环境、设定、情绪流，并生成词典规范。本框支持全手动或二次修改内容..."
                            className="flex-1 h-full w-full text-text-dark bg-bg-dark/50"
                        />
                    </div>
                </div>

                {/* Col 3: Units */}
                <div className="flex-[1.5] flex flex-col bg-surface/50 border border-[rgba(255,255,255,0.05)] rounded-xl overflow-hidden min-w-0">
                    <div className="flex-none p-4 border-b border-[rgba(255,255,255,0.05)] bg-surface-dark flex items-center justify-between">
                        <span className="text-sm font-medium text-accent">【三】生成 Seedance 视频提示词</span>
                        <UiButton
                            variant="primary"
                            size="sm"
                            disabled={isGeneratingUnits || !sourceScript.trim()}
                            onClick={handleGenerateUnits}
                        >
                            {isGeneratingUnits ? '正在排布镜头拆分...' : '自动设计视听组合单元'}
                        </UiButton>
                    </div>
                    <div className="flex-1 p-4 overflow-hidden flex flex-col min-h-0">
                        <UiTextAreaField
                            value={audiovisualUnits}
                            onChange={(e) => setAudiovisualUnits(e.target.value)}
                            disabled={isGeneratingUnits}
                            placeholder="包含镜头拉伸、角色状态、动作台词、衔接等极详尽且能直接复制给生成模型的最细分层..."
                            className="flex-1 h-full w-full text-text-dark bg-bg-dark/50"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
