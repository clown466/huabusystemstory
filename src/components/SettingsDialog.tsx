import { useState, useCallback, useEffect, useMemo } from 'react';
import { X, Eye, EyeOff, FolderOpen, Plus, Trash2 } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import { getVersion } from '@tauri-apps/api/app';
import { open } from '@tauri-apps/plugin-dialog';
import { openUrl } from '@tauri-apps/plugin-opener';
import { useSettingsStore } from '@/stores/settingsStore';
import { UiCheckbox, UiSelect } from '@/components/ui';
import { UI_CONTENT_OVERLAY_INSET_CLASS, UI_DIALOG_TRANSITION_MS } from '@/components/ui/motion';
import { useDialogTransition } from '@/components/ui/useDialogTransition';
import {
  API_AGGREGATION_PROVIDER_PRESETS,
  findApiAggregationProviderPresetByBaseUrl,
} from '@/features/canvas/application/providerPresets';
import {
  assignGlobalApiKeyForBaseUrl,
  resolveGlobalApiKeyForBaseUrl,
  type GlobalApiKeysByBaseUrl,
} from '@/features/canvas/application/globalApiKeyByBaseUrl';
import {
  getChatModel,
  listChatModels,
  listImageModels,
  listModelProviders,
} from '@/features/canvas/models';
import { GRSAI_NANO_BANANA_PRO_MODEL_OPTIONS } from '@/features/canvas/models/providers/grsai';
import providerGuideMarkdown from '../../docs/settings/provider-guide.md?raw';
import type { SettingsCategory } from '@/features/settings/settingsEvents';
import type { ChatModelConfig, ImageModelConfig } from '@/stores/settingsStore';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialCategory?: SettingsCategory;
  onCheckUpdate?: () => Promise<'has-update' | 'up-to-date' | 'failed'>;
}

type ProviderSettingsTab = 'chat' | 'image' | 'video' | 'music' | 'tool';

export function SettingsDialog({
  isOpen,
  onClose,
  initialCategory = 'general',
  onCheckUpdate,
}: SettingsDialogProps) {
  const { t } = useTranslation();
  const {
    apiKeys,
    chatGlobalApiKey,
    chatGlobalBaseUrl,
    chatGlobalApiKeysByBaseUrl,
    chatModelConfigs,
    imageGlobalApiKey,
    imageGlobalBaseUrl,
    imageGlobalApiKeysByBaseUrl,
    imageModelConfigs,
    grsaiNanoBananaProModel,
    hideProviderGuidePopover,
    downloadPresetPaths,
    useUploadFilenameAsNodeTitle,
    storyboardGenKeepStyleConsistent,
    storyboardGenDisableTextInImage,
    ignoreAtTagWhenCopyingAndGenerating,
    uiRadiusPreset,
    themeTonePreset,
    accentColor,
    canvasEdgeRoutingMode,
    autoCheckAppUpdateOnLaunch,
    enableUpdateDialog,
    setProviderApiKey,
    setChatGlobalBaseUrl,
    setChatGlobalApiKeysByBaseUrl,
    setChatModelConfig,
    setImageGlobalBaseUrl,
    setImageGlobalApiKeysByBaseUrl,
    setImageModelConfig,
    setGrsaiNanoBananaProModel,
    setDownloadPresetPaths,
    setUseUploadFilenameAsNodeTitle,
    setStoryboardGenKeepStyleConsistent,
    setStoryboardGenDisableTextInImage,
    setIgnoreAtTagWhenCopyingAndGenerating,
    setUiRadiusPreset,
    setThemeTonePreset,
    setAccentColor,
    setCanvasEdgeRoutingMode,
    setAutoCheckAppUpdateOnLaunch,
    setEnableUpdateDialog,
  } = useSettingsStore();
  const providers = useMemo(() => {
    const providerOrder = ['ppio', 'fal', 'kie', 'grsai'];
    const providerIndex = new Map(providerOrder.map((id, index) => [id, index]));
    return listModelProviders().slice().sort((left, right) => {
      const leftIndex = providerIndex.get(left.id) ?? Number.MAX_SAFE_INTEGER;
      const rightIndex = providerIndex.get(right.id) ?? Number.MAX_SAFE_INTEGER;
      return leftIndex - rightIndex;
    });
  }, []);
  const chatModels = useMemo(() => listChatModels(), []);
  const imageModels = useMemo(() => listImageModels(), []);
  const [activeCategory, setActiveCategory] = useState<SettingsCategory>(initialCategory);
  const [activeProviderTab, setActiveProviderTab] = useState<ProviderSettingsTab>('chat');
  const [appVersion, setAppVersion] = useState<string>('');
  const [localApiKeys, setLocalApiKeys] = useState<Record<string, string>>(apiKeys);
  const [localChatGlobalApiKey, setLocalChatGlobalApiKey] = useState(chatGlobalApiKey);
  const [localChatGlobalBaseUrl, setLocalChatGlobalBaseUrl] = useState(chatGlobalBaseUrl);
  const [localChatGlobalApiKeysByBaseUrl, setLocalChatGlobalApiKeysByBaseUrl] =
    useState<GlobalApiKeysByBaseUrl>(chatGlobalApiKeysByBaseUrl);
  const [localChatModelConfigs, setLocalChatModelConfigs] = useState<Record<string, ChatModelConfig>>(
    chatModelConfigs
  );
  const [localImageGlobalApiKey, setLocalImageGlobalApiKey] = useState(imageGlobalApiKey);
  const [localImageGlobalBaseUrl, setLocalImageGlobalBaseUrl] = useState(imageGlobalBaseUrl);
  const [localImageGlobalApiKeysByBaseUrl, setLocalImageGlobalApiKeysByBaseUrl] =
    useState<GlobalApiKeysByBaseUrl>(imageGlobalApiKeysByBaseUrl);
  const [localImageModelConfigs, setLocalImageModelConfigs] = useState<Record<string, ImageModelConfig>>(
    imageModelConfigs
  );
  const [localGrsaiNanoBananaProModel, setLocalGrsaiNanoBananaProModel] = useState(
    grsaiNanoBananaProModel
  );
  const [localDownloadPathInput, setLocalDownloadPathInput] = useState('');
  const [localDownloadPresetPaths, setLocalDownloadPresetPaths] = useState(downloadPresetPaths);
  const [localUseUploadFilenameAsNodeTitle, setLocalUseUploadFilenameAsNodeTitle] = useState(
    useUploadFilenameAsNodeTitle
  );
  const [localStoryboardGenKeepStyleConsistent, setLocalStoryboardGenKeepStyleConsistent] =
    useState(storyboardGenKeepStyleConsistent);
  const [localStoryboardGenDisableTextInImage, setLocalStoryboardGenDisableTextInImage] = useState(
    storyboardGenDisableTextInImage
  );
  const [localIgnoreAtTagWhenCopyingAndGenerating, setLocalIgnoreAtTagWhenCopyingAndGenerating] =
    useState(ignoreAtTagWhenCopyingAndGenerating);
  const [localUiRadiusPreset, setLocalUiRadiusPreset] = useState(uiRadiusPreset);
  const [localThemeTonePreset, setLocalThemeTonePreset] = useState(themeTonePreset);
  const [localAccentColor, setLocalAccentColor] = useState(accentColor);
  const [localCanvasEdgeRoutingMode, setLocalCanvasEdgeRoutingMode] = useState(canvasEdgeRoutingMode);
  const [localAutoCheckAppUpdateOnLaunch, setLocalAutoCheckAppUpdateOnLaunch] = useState(
    autoCheckAppUpdateOnLaunch
  );
  const [localEnableUpdateDialog, setLocalEnableUpdateDialog] = useState(enableUpdateDialog);
  const [checkUpdateStatus, setCheckUpdateStatus] = useState<'' | 'checking' | 'has-update' | 'up-to-date' | 'failed'>('');
  const [revealedApiKeys, setRevealedApiKeys] = useState<Record<string, boolean>>({});
  const selectedChatAggregationPreset = useMemo(
    () => findApiAggregationProviderPresetByBaseUrl(localChatGlobalBaseUrl),
    [localChatGlobalBaseUrl]
  );
  const selectedImageAggregationPreset = useMemo(
    () => findApiAggregationProviderPresetByBaseUrl(localImageGlobalBaseUrl),
    [localImageGlobalBaseUrl]
  );
  const { shouldRender, isVisible } = useDialogTransition(isOpen, UI_DIALOG_TRANSITION_MS);

  useEffect(() => {
    let mounted = true;
    const loadAppVersion = async () => {
      try {
        const version = await getVersion();
        if (mounted) {
          setAppVersion(version);
        }
      } catch {
        if (mounted) {
          setAppVersion('');
        }
      }
    };
    void loadAppVersion();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setActiveCategory(initialCategory);
    setActiveProviderTab('chat');
    setLocalApiKeys(apiKeys);
    setLocalChatGlobalApiKey(chatGlobalApiKey);
    setLocalChatGlobalBaseUrl(chatGlobalBaseUrl);
    setLocalChatGlobalApiKeysByBaseUrl(chatGlobalApiKeysByBaseUrl);
    setLocalChatModelConfigs(chatModelConfigs);
    setLocalImageGlobalApiKey(imageGlobalApiKey);
    setLocalImageGlobalBaseUrl(imageGlobalBaseUrl);
    setLocalImageGlobalApiKeysByBaseUrl(imageGlobalApiKeysByBaseUrl);
    setLocalImageModelConfigs(imageModelConfigs);
    setLocalDownloadPresetPaths(downloadPresetPaths);
    setLocalGrsaiNanoBananaProModel(grsaiNanoBananaProModel);
    setLocalUseUploadFilenameAsNodeTitle(useUploadFilenameAsNodeTitle);
    setLocalStoryboardGenKeepStyleConsistent(storyboardGenKeepStyleConsistent);
    setLocalStoryboardGenDisableTextInImage(storyboardGenDisableTextInImage);
    setLocalIgnoreAtTagWhenCopyingAndGenerating(ignoreAtTagWhenCopyingAndGenerating);
    setLocalUiRadiusPreset(uiRadiusPreset);
    setLocalThemeTonePreset(themeTonePreset);
    setLocalAccentColor(accentColor);
    setLocalCanvasEdgeRoutingMode(canvasEdgeRoutingMode);
    setLocalAutoCheckAppUpdateOnLaunch(autoCheckAppUpdateOnLaunch);
    setLocalEnableUpdateDialog(enableUpdateDialog);
    setCheckUpdateStatus('');
    setRevealedApiKeys({});
    setLocalDownloadPathInput('');
  }, [
    apiKeys,
    chatGlobalApiKey,
    chatGlobalBaseUrl,
    chatGlobalApiKeysByBaseUrl,
    chatModelConfigs,
    imageGlobalApiKey,
    imageGlobalBaseUrl,
    imageGlobalApiKeysByBaseUrl,
    imageModelConfigs,
    downloadPresetPaths,
    grsaiNanoBananaProModel,
    isOpen,
    useUploadFilenameAsNodeTitle,
    storyboardGenKeepStyleConsistent,
    storyboardGenDisableTextInImage,
    ignoreAtTagWhenCopyingAndGenerating,
    uiRadiusPreset,
    themeTonePreset,
    accentColor,
    canvasEdgeRoutingMode,
    autoCheckAppUpdateOnLaunch,
    enableUpdateDialog,
    initialCategory,
  ]);

  const handleSave = useCallback(() => {
    providers.forEach((provider) => {
      setProviderApiKey(provider.id, localApiKeys[provider.id] ?? '');
    });
    setChatGlobalApiKeysByBaseUrl(localChatGlobalApiKeysByBaseUrl);
    setChatGlobalBaseUrl(localChatGlobalBaseUrl);
    Object.entries(localChatModelConfigs).forEach(([modelId, config]) => {
      setChatModelConfig(modelId, config);
    });
    setImageGlobalApiKeysByBaseUrl(localImageGlobalApiKeysByBaseUrl);
    setImageGlobalBaseUrl(localImageGlobalBaseUrl);
    Object.entries(localImageModelConfigs).forEach(([modelId, config]) => {
      setImageModelConfig(modelId, config);
    });
    setGrsaiNanoBananaProModel(localGrsaiNanoBananaProModel);
    setDownloadPresetPaths(localDownloadPresetPaths);
    setUseUploadFilenameAsNodeTitle(localUseUploadFilenameAsNodeTitle);
    setStoryboardGenKeepStyleConsistent(localStoryboardGenKeepStyleConsistent);
    setStoryboardGenDisableTextInImage(localStoryboardGenDisableTextInImage);
    setIgnoreAtTagWhenCopyingAndGenerating(localIgnoreAtTagWhenCopyingAndGenerating);
    setUiRadiusPreset(localUiRadiusPreset);
    setThemeTonePreset(localThemeTonePreset);
    setAccentColor(localAccentColor);
    setCanvasEdgeRoutingMode(localCanvasEdgeRoutingMode);
    setAutoCheckAppUpdateOnLaunch(localAutoCheckAppUpdateOnLaunch);
    setEnableUpdateDialog(localEnableUpdateDialog);
    onClose();
  }, [
    localApiKeys,
    localChatGlobalApiKey,
    localChatGlobalBaseUrl,
    localChatGlobalApiKeysByBaseUrl,
    localChatModelConfigs,
    localImageGlobalApiKey,
    localImageGlobalBaseUrl,
    localImageGlobalApiKeysByBaseUrl,
    localImageModelConfigs,
    localDownloadPresetPaths,
    localGrsaiNanoBananaProModel,
    localUseUploadFilenameAsNodeTitle,
    localStoryboardGenKeepStyleConsistent,
    localStoryboardGenDisableTextInImage,
    localIgnoreAtTagWhenCopyingAndGenerating,
    localUiRadiusPreset,
    localThemeTonePreset,
    localAccentColor,
    localCanvasEdgeRoutingMode,
    localAutoCheckAppUpdateOnLaunch,
    localEnableUpdateDialog,
    providers,
    setProviderApiKey,
    setChatGlobalBaseUrl,
    setChatGlobalApiKeysByBaseUrl,
    setChatModelConfig,
    setImageGlobalBaseUrl,
    setImageGlobalApiKeysByBaseUrl,
    setImageModelConfig,
    setGrsaiNanoBananaProModel,
    setDownloadPresetPaths,
    setUseUploadFilenameAsNodeTitle,
    setStoryboardGenKeepStyleConsistent,
    setStoryboardGenDisableTextInImage,
    setIgnoreAtTagWhenCopyingAndGenerating,
    setUiRadiusPreset,
    setThemeTonePreset,
    setAccentColor,
    setCanvasEdgeRoutingMode,
    setAutoCheckAppUpdateOnLaunch,
    setEnableUpdateDialog,
    onClose,
  ]);

  const updateLocalChatGlobalApiKey = useCallback((apiKey: string) => {
    setLocalChatGlobalApiKey(apiKey);
    setLocalChatGlobalApiKeysByBaseUrl((previous) =>
      assignGlobalApiKeyForBaseUrl(previous, localChatGlobalBaseUrl, apiKey)
    );
  }, [localChatGlobalBaseUrl]);

  const updateLocalChatGlobalBaseUrl = useCallback((baseUrl: string) => {
    setLocalChatGlobalApiKeysByBaseUrl((previous) =>
      assignGlobalApiKeyForBaseUrl(previous, localChatGlobalBaseUrl, localChatGlobalApiKey)
    );
    setLocalChatGlobalBaseUrl(baseUrl);
    setLocalChatGlobalApiKey(resolveGlobalApiKeyForBaseUrl(localChatGlobalApiKeysByBaseUrl, baseUrl));
  }, [localChatGlobalApiKey, localChatGlobalApiKeysByBaseUrl, localChatGlobalBaseUrl]);

  const updateLocalImageGlobalApiKey = useCallback((apiKey: string) => {
    setLocalImageGlobalApiKey(apiKey);
    setLocalImageGlobalApiKeysByBaseUrl((previous) =>
      assignGlobalApiKeyForBaseUrl(previous, localImageGlobalBaseUrl, apiKey)
    );
  }, [localImageGlobalBaseUrl]);

  const updateLocalImageGlobalBaseUrl = useCallback((baseUrl: string) => {
    setLocalImageGlobalApiKeysByBaseUrl((previous) =>
      assignGlobalApiKeyForBaseUrl(previous, localImageGlobalBaseUrl, localImageGlobalApiKey)
    );
    setLocalImageGlobalBaseUrl(baseUrl);
    setLocalImageGlobalApiKey(resolveGlobalApiKeyForBaseUrl(localImageGlobalApiKeysByBaseUrl, baseUrl));
  }, [localImageGlobalApiKey, localImageGlobalApiKeysByBaseUrl, localImageGlobalBaseUrl]);

  const handleCheckUpdate = useCallback(async () => {
    if (!onCheckUpdate) {
      return;
    }

    setCheckUpdateStatus('checking');
    const status = await onCheckUpdate();
    setCheckUpdateStatus(status);
  }, [onCheckUpdate]);

  const handlePickDownloadPath = useCallback(async () => {
    try {
      const selected = await open({
        directory: true,
        multiple: false,
      });
      if (!selected || Array.isArray(selected)) {
        return;
      }
      setLocalDownloadPresetPaths((previous) => {
        if (previous.includes(selected)) {
          return previous;
        }
        return [...previous, selected].slice(0, 8);
      });
    } catch (error) {
      console.error('Failed to pick download path', error);
    }
  }, []);

  const handleAddDownloadPathFromInput = useCallback(() => {
    const next = localDownloadPathInput.trim();
    if (!next) {
      return;
    }
    setLocalDownloadPresetPaths((previous) => {
      if (previous.includes(next)) {
        return previous;
      }
      return [...previous, next].slice(0, 8);
    });
    setLocalDownloadPathInput('');
  }, [localDownloadPathInput]);

  const handleRemoveDownloadPath = useCallback((path: string) => {
    setLocalDownloadPresetPaths((previous) => previous.filter((value) => value !== path));
  }, []);

  const handleMarkdownLinkClick = useCallback((href?: string) => {
    if (!href) {
      return;
    }
    void openUrl(href);
  }, []);

  const updateLocalChatModelConfig = useCallback((
    modelId: string,
    patch: Partial<ChatModelConfig>
  ) => {
    setLocalChatModelConfigs((previous) => {
      const fallback = getChatModel(modelId);
      const current = previous[modelId] ?? {
        modelId: fallback.defaultModelId,
        apiKey: '',
        baseUrl: '',
      };

      return {
        ...previous,
        [modelId]: {
          ...current,
          ...patch,
        },
      };
    });
  }, []);

  const updateLocalImageModelConfig = useCallback((
    modelId: string,
    patch: Partial<ImageModelConfig>
  ) => {
    setLocalImageModelConfigs((previous) => {
      const current = previous[modelId] ?? {
        modelId,
        apiKey: '',
        baseUrl: '',
      };

      return {
        ...previous,
        [modelId]: {
          ...current,
          ...patch,
        },
        };
      });
  }, []);

  if (!shouldRender) return null;

  return (
    <div className={`fixed ${UI_CONTENT_OVERLAY_INSET_CLASS} z-50 flex items-center justify-center`}>
      <div
        className={`absolute inset-0 bg-surface/80 backdrop-blur-xl transition-[opacity,backdrop-filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${isVisible ? 'opacity-100' : 'opacity-0 backdrop-blur-none cursor-default'}`}
        onClick={onClose}
      />
      <div className="relative w-[min(96vw,1120px)] perspective-1000">
        <div
          className={`relative mx-auto h-[500px] w-[700px] flex overflow-hidden rounded border border-border bg-bg shadow-2xl transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${isVisible ? 'opacity-100 translate-y-0 scale-100 blur-none rotate-x-0' : 'opacity-0 translate-y-12 scale-[0.98] blur-xl -rotate-x-2'}`}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 p-1 hover:bg-bg-dark rounded transition-colors z-10"
          >
            <X className="w-5 h-5 text-text-muted" />
          </button>

          {/* Sidebar */}
          <div className="w-[180px] bg-bg-dark border-r border-border-dark flex flex-col">
            <div className="px-4 py-4">
              <span className="text-xs font-medium text-text-muted uppercase tracking-wider">
                {t('settings.title')}
              </span>
            </div>

            <nav className="flex-1">
              <button
                onClick={() => setActiveCategory('general')}
                className={`
                w-full flex items-center gap-3 px-4 py-2.5 text-left
                transition-colors
                ${activeCategory === 'general'
                    ? 'bg-accent/10 text-text-dark border-l-2 border-accent'
                    : 'text-text-muted hover:bg-bg-dark hover:text-text-dark'
                  }
              `}
              >
                <span className="text-sm">{t('settings.general')}</span>
              </button>

              <button
                onClick={() => setActiveCategory('providers')}
                className={`
                w-full flex items-center gap-3 px-4 py-2.5 text-left
                transition-colors
                ${activeCategory === 'providers'
                    ? 'bg-accent/10 text-text-dark border-l-2 border-accent'
                    : 'text-text-muted hover:bg-bg-dark hover:text-text-dark'
                  }
              `}
              >
                <span className="text-sm">{t('settings.providers')}</span>
              </button>

              <button
                onClick={() => setActiveCategory('appearance')}
                className={`
                w-full flex items-center gap-3 px-4 py-2.5 text-left
                transition-colors
                ${activeCategory === 'appearance'
                    ? 'bg-accent/10 text-text-dark border-l-2 border-accent'
                    : 'text-text-muted hover:bg-bg-dark hover:text-text-dark'
                  }
              `}
              >
                <span className="text-sm">{t('settings.appearance')}</span>
              </button>

              <button
                onClick={() => setActiveCategory('about')}
                className={`
                w-full flex items-center gap-3 px-4 py-2.5 text-left
                transition-colors
                ${activeCategory === 'about'
                    ? 'bg-accent/10 text-text-dark border-l-2 border-accent'
                    : 'text-text-muted hover:bg-bg-dark hover:text-text-dark'
                  }
              `}
              >
                <span className="text-sm">{t('settings.about')}</span>
              </button>
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col">
            {activeCategory === 'providers' && (
              <>
                <div className="px-6 py-5 border-b border-border-dark">
                  <h2 className="text-lg font-semibold text-text-dark">
                    {t('settings.providers')}
                  </h2>
                  <p className="text-sm text-text-muted mt-1">
                    {t('settings.providersDesc')}
                  </p>
                </div>

                <div className="border-b border-border-dark px-6 pt-4">
                  <div className="flex gap-5 text-sm">
                    <button
                      type="button"
                      onClick={() => setActiveProviderTab('chat')}
                      className={`border-b-2 pb-3 transition-colors ${
                        activeProviderTab === 'chat'
                          ? 'border-accent text-text-dark'
                          : 'border-transparent text-text-muted hover:text-text-dark'
                      }`}
                    >
                      Chat {chatModels.length > 0 ? `(${chatModels.length})` : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveProviderTab('image')}
                      className={`border-b-2 pb-3 transition-colors ${
                        activeProviderTab === 'image'
                          ? 'border-accent text-text-dark'
                          : 'border-transparent text-text-muted hover:text-text-dark'
                      }`}
                    >
                      Image {imageModels.length > 0 ? `(${imageModels.length})` : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveProviderTab('video')}
                      className={`border-b-2 pb-3 transition-colors ${
                        activeProviderTab === 'video'
                          ? 'border-accent text-text-dark'
                          : 'border-transparent text-text-muted hover:text-text-dark'
                      }`}
                    >
                      Video (0)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveProviderTab('music')}
                      className={`border-b-2 pb-3 transition-colors ${
                        activeProviderTab === 'music'
                          ? 'border-accent text-text-dark'
                          : 'border-transparent text-text-muted hover:text-text-dark'
                      }`}
                    >
                      Music (0)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveProviderTab('tool')}
                      className={`border-b-2 pb-3 transition-colors ${
                        activeProviderTab === 'tool'
                          ? 'border-accent text-text-dark'
                          : 'border-transparent text-text-muted hover:text-text-dark'
                      }`}
                    >
                      工具
                    </button>
                  </div>
                </div>

                <div className="ui-scrollbar flex-1 space-y-4 overflow-y-auto p-6">
                  {activeProviderTab === 'chat' && (
                    <>
                      <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                        <div className="mb-3">
                          <h3 className="text-sm font-medium text-text-dark">API 聚合站</h3>
                          <p className="mt-1 text-xs text-text-muted">
                            点击下面的预设可以直接填入 Chat 的 Global Base URL。
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {API_AGGREGATION_PROVIDER_PRESETS.map((preset) => {
                            const isActive = selectedChatAggregationPreset?.id === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => updateLocalChatGlobalBaseUrl(preset.baseUrl)}
                                className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                                  isActive
                                    ? 'border-accent bg-accent/10'
                                    : 'border-border-dark bg-surface-dark hover:bg-surface-dark/70'
                                }`}
                              >
                                <div className="text-sm font-medium text-text-dark">{preset.label}</div>
                                <div className="mt-1 text-xs text-text-muted">{preset.baseUrl}</div>
                              </button>
                            );
                          })}
                        </div>
                        {selectedChatAggregationPreset && (
                          <p className="mt-3 text-xs text-text-muted">
                            {selectedChatAggregationPreset.description}
                          </p>
                        )}
                      </div>

                      <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                        <div className="mb-3">
                          <h3 className="text-sm font-medium text-text-dark">Global Base URL</h3>
                          <p className="mt-1 text-xs text-text-muted">
                            修改后会默认应用到所有 Chat 模型，模型卡片里仍然可以单独覆盖。
                          </p>
                        </div>
                        <input
                          value={localChatGlobalBaseUrl}
                          onChange={(event) => updateLocalChatGlobalBaseUrl(event.target.value)}
                          placeholder="https://ai.comfly.chat 或 https://timeai.chat"
                          className="w-full rounded border border-border-dark bg-surface-dark px-3 py-2 text-sm text-text-dark placeholder:text-text-muted"
                        />
                      </div>

                      <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                        <div className="mb-3">
                          <h3 className="text-sm font-medium text-text-dark">Global API Key</h3>
                          <p className="mt-1 text-xs text-text-muted">
                            作为 Chat 模型默认密钥，单个模型未填写时会回退到这里。
                          </p>
                        </div>
                        <div className="relative">
                          <input
                            type={revealedApiKeys['chat-global'] ? 'text' : 'password'}
                            value={localChatGlobalApiKey}
                            onChange={(event) => updateLocalChatGlobalApiKey(event.target.value)}
                            placeholder={t('settings.enterApiKey')}
                            className="w-full rounded border border-border-dark bg-surface-dark px-3 py-2 pr-10 text-sm text-text-dark placeholder:text-text-muted"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedApiKeys((previous) => ({
                                ...previous,
                                'chat-global': !previous['chat-global'],
                              }))
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 hover:bg-bg-dark"
                          >
                            {revealedApiKeys['chat-global'] ? (
                              <EyeOff className="h-4 w-4 text-text-muted" />
                            ) : (
                              <Eye className="h-4 w-4 text-text-muted" />
                            )}
                          </button>
                        </div>
                      </div>

                      {chatModels.map((chatModel) => {
                        const localConfig = localChatModelConfigs[chatModel.id] ?? {
                          modelId: chatModel.defaultModelId,
                          apiKey: '',
                          baseUrl: '',
                        };
                        const modelApiRevealKey = `${chatModel.id}-api`;

                        return (
                          <div
                            key={chatModel.id}
                            className="rounded-lg border border-border-dark bg-bg-dark p-4"
                          >
                            <div className="mb-4 flex items-center justify-between gap-3">
                              <div>
                                <h3 className="text-sm font-medium text-text-dark">
                                  {chatModel.displayName}
                                </h3>
                                <p className="mt-1 text-xs text-text-muted">
                                  {chatModel.description}
                                </p>
                              </div>
                              <span className="rounded border border-accent/30 bg-accent/10 px-2 py-0.5 text-xs text-accent">
                                {chatModel.providerLabel}
                              </span>
                            </div>

                            <div className="space-y-3">
                              <div>
                                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-text-muted">
                                  Model ID
                                </label>
                                <input
                                  value={localConfig.modelId}
                                  onChange={(event) =>
                                    updateLocalChatModelConfig(chatModel.id, {
                                      modelId: event.target.value,
                                    })
                                  }
                                  placeholder={chatModel.defaultModelId}
                                  className="w-full rounded border border-border-dark bg-surface-dark px-3 py-2 text-sm text-text-dark placeholder:text-text-muted"
                                />
                              </div>

                              <div>
                                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-text-muted">
                                  API Key
                                </label>
                                <div className="relative">
                                  <input
                                    type={revealedApiKeys[modelApiRevealKey] ? 'text' : 'password'}
                                    value={localConfig.apiKey}
                                    onChange={(event) =>
                                      updateLocalChatModelConfig(chatModel.id, {
                                        apiKey: event.target.value,
                                      })
                                    }
                                    placeholder="sk-..."
                                    className="w-full rounded border border-border-dark bg-surface-dark px-3 py-2 pr-10 text-sm text-text-dark placeholder:text-text-muted"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevealedApiKeys((previous) => ({
                                        ...previous,
                                        [modelApiRevealKey]: !previous[modelApiRevealKey],
                                      }))
                                    }
                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 hover:bg-bg-dark"
                                  >
                                    {revealedApiKeys[modelApiRevealKey] ? (
                                      <EyeOff className="h-4 w-4 text-text-muted" />
                                    ) : (
                                      <Eye className="h-4 w-4 text-text-muted" />
                                    )}
                                  </button>
                                </div>
                              </div>

                              <div>
                                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-text-muted">
                                  Base URL
                                </label>
                                <input
                                  value={localConfig.baseUrl}
                                  onChange={(event) =>
                                    updateLocalChatModelConfig(chatModel.id, {
                                      baseUrl: event.target.value,
                                    })
                                  }
                                  placeholder={chatModel.defaultBaseUrl}
                                  className="w-full rounded border border-border-dark bg-surface-dark px-3 py-2 text-sm text-text-dark placeholder:text-text-muted"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}

                  {activeProviderTab === 'image' && (
                    <>
                      <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                        <div className="mb-3">
                          <h3 className="text-sm font-medium text-text-dark">API 聚合站</h3>
                          <p className="mt-1 text-xs text-text-muted">
                            点击下面的预设可以直接填入 Image 的 Global Base URL。
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {API_AGGREGATION_PROVIDER_PRESETS.map((preset) => {
                            const isActive = selectedImageAggregationPreset?.id === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => updateLocalImageGlobalBaseUrl(preset.baseUrl)}
                                className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                                  isActive
                                    ? 'border-accent bg-accent/10'
                                    : 'border-border-dark bg-surface-dark hover:bg-surface-dark/70'
                                }`}
                              >
                                <div className="text-sm font-medium text-text-dark">{preset.label}</div>
                                <div className="mt-1 text-xs text-text-muted">{preset.baseUrl}</div>
                              </button>
                            );
                          })}
                        </div>
                        {selectedImageAggregationPreset && (
                          <p className="mt-3 text-xs text-text-muted">
                            {selectedImageAggregationPreset.description}
                          </p>
                        )}
                      </div>

                      <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                        <div className="mb-3">
                          <h3 className="text-sm font-medium text-text-dark">Global Base URL</h3>
                          <p className="mt-1 text-xs text-text-muted">
                            图片模型默认使用这里的 Base URL，模型卡片里可以单独覆盖。
                          </p>
                        </div>
                        <input
                          value={localImageGlobalBaseUrl}
                          onChange={(event) => updateLocalImageGlobalBaseUrl(event.target.value)}
                          placeholder="https://ai.comfly.chat 或 https://timeai.chat"
                          className="w-full rounded border border-border-dark bg-surface-dark px-3 py-2 text-sm text-text-dark placeholder:text-text-muted"
                        />
                      </div>

                      <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                        <div className="mb-3">
                          <h3 className="text-sm font-medium text-text-dark">Global API Key</h3>
                          <p className="mt-1 text-xs text-text-muted">
                            作为图片模型默认密钥，单个模型未填写时会回退到这里。
                          </p>
                        </div>
                        <div className="relative">
                          <input
                            type={revealedApiKeys['image-global'] ? 'text' : 'password'}
                            value={localImageGlobalApiKey}
                            onChange={(event) => updateLocalImageGlobalApiKey(event.target.value)}
                            placeholder={t('settings.enterApiKey')}
                            className="w-full rounded border border-border-dark bg-surface-dark px-3 py-2 pr-10 text-sm text-text-dark placeholder:text-text-muted"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedApiKeys((previous) => ({
                                ...previous,
                                'image-global': !previous['image-global'],
                              }))
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 hover:bg-bg-dark"
                          >
                            {revealedApiKeys['image-global'] ? (
                              <EyeOff className="h-4 w-4 text-text-muted" />
                            ) : (
                              <Eye className="h-4 w-4 text-text-muted" />
                            )}
                          </button>
                        </div>
                      </div>

                      {imageModels.map((imageModel) => {
                        const localConfig = localImageModelConfigs[imageModel.id] ?? {
                          modelId: imageModel.resolveRequest({ referenceImageCount: 0 }).requestModel,
                          apiKey: '',
                          baseUrl: '',
                        };
                        const apiRevealKey = `${imageModel.id}-api`;

                        return (
                          <div key={imageModel.id} className="rounded-lg border border-border-dark bg-bg-dark p-4">
                            <div className="mb-4 flex items-center justify-between gap-3">
                              <div>
                                <h3 className="text-sm font-medium text-text-dark">
                                  {imageModel.displayName}
                                </h3>
                                <p className="mt-1 text-xs text-text-muted">
                                  {imageModel.description}
                                </p>
                              </div>
                              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
                                Image
                              </span>
                            </div>

                            <div className="space-y-3">
                              <div>
                                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-text-muted">
                                  Model ID
                                </label>
                                <input
                                  value={localConfig.modelId}
                                  onChange={(event) =>
                                    updateLocalImageModelConfig(imageModel.id, {
                                      modelId: event.target.value,
                                    })
                                  }
                                  placeholder={imageModel.resolveRequest({ referenceImageCount: 0 }).requestModel}
                                  className="w-full rounded border border-border-dark bg-surface-dark px-3 py-2 text-sm text-text-dark placeholder:text-text-muted"
                                />
                              </div>

                              <div>
                                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-text-muted">
                                  API Key
                                </label>
                                <div className="relative">
                                  <input
                                    type={revealedApiKeys[apiRevealKey] ? 'text' : 'password'}
                                    value={localConfig.apiKey}
                                    onChange={(event) =>
                                      updateLocalImageModelConfig(imageModel.id, {
                                        apiKey: event.target.value,
                                      })
                                    }
                                    placeholder="sk-..."
                                    className="w-full rounded border border-border-dark bg-surface-dark px-3 py-2 pr-10 text-sm text-text-dark placeholder:text-text-muted"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevealedApiKeys((previous) => ({
                                        ...previous,
                                        [apiRevealKey]: !previous[apiRevealKey],
                                      }))
                                    }
                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 hover:bg-bg-dark"
                                  >
                                    {revealedApiKeys[apiRevealKey] ? (
                                      <EyeOff className="h-4 w-4 text-text-muted" />
                                    ) : (
                                      <Eye className="h-4 w-4 text-text-muted" />
                                    )}
                                  </button>
                                </div>
                              </div>

                              <div>
                                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-text-muted">
                                  Base URL
                                </label>
                                <input
                                  value={localConfig.baseUrl}
                                  onChange={(event) =>
                                    updateLocalImageModelConfig(imageModel.id, {
                                      baseUrl: event.target.value,
                                    })
                                  }
                                  placeholder={localImageGlobalBaseUrl || 'https://ai.comfly.chat'}
                                  className="w-full rounded border border-border-dark bg-surface-dark px-3 py-2 text-sm text-text-dark placeholder:text-text-muted"
                                />
                              </div>
                            </div>

                            {imageModel.id.includes('grsai') && (
                              <div className="mt-3">
                                <div className="mb-1 text-xs font-medium text-text-dark">
                                  {t('settings.nanoBananaProModel')}
                                </div>
                                <p className="mb-2 text-xs text-text-muted">
                                  <Trans
                                    i18nKey="settings.nanoBananaProModelDesc"
                                    components={{
                                      modelListLink: (
                                        <a
                                          href="https://grsai.com/zh/dashboard/models"
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-accent hover:underline"
                                        />
                                      ),
                                    }}
                                  />
                                </p>
                                <UiSelect
                                  value={localGrsaiNanoBananaProModel}
                                  onChange={(event) =>
                                    setLocalGrsaiNanoBananaProModel(event.target.value)
                                  }
                                  className="h-9 text-sm"
                                >
                                  {GRSAI_NANO_BANANA_PRO_MODEL_OPTIONS.map((option) => (
                                    <option key={option} value={option}>
                                      {option}
                                    </option>
                                  ))}
                                </UiSelect>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </>
                  )}

                  {(activeProviderTab === 'video' || activeProviderTab === 'music' || activeProviderTab === 'tool') && (
                    <div className="rounded-lg border border-border-dark bg-bg-dark p-4 text-sm text-text-muted">
                      这一栏的模型接口配置结构已经预留，等对应节点接入后再把模型卡片和调用链路补上。
                    </div>
                  )}
                </div>

                <div className="px-6 py-4 border-t border-border-dark flex justify-end">
                  <button
                    onClick={handleSave}
                    className="px-4 py-2 text-sm font-medium bg-accent text-white rounded
                             hover:bg-accent/80 transition-colors"
                  >
                    {t('common.save')}
                  </button>
                </div>
              </>
            )}

            {activeCategory === 'appearance' && (
              <>
                <div className="px-6 py-5 border-b border-border-dark">
                  <h2 className="text-lg font-semibold text-text-dark">
                    {t('settings.appearance')}
                  </h2>
                  <p className="text-sm text-text-muted mt-1">
                    {t('settings.appearanceDesc')}
                  </p>
                </div>

                <div className="ui-scrollbar flex-1 space-y-4 overflow-y-auto p-6">
                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                    <h3 className="text-sm font-medium text-text-dark">
                      {t('settings.radiusPreset')}
                    </h3>
                    <p className="mt-1 text-xs text-text-muted">
                      {t('settings.radiusPresetDesc')}
                    </p>
                    <div className="mt-3">
                      <UiSelect
                        value={localUiRadiusPreset}
                        onChange={(event) =>
                          setLocalUiRadiusPreset(event.target.value as typeof localUiRadiusPreset)
                        }
                        className="h-9 text-sm"
                      >
                        <option value="compact">{t('settings.radiusCompact')}</option>
                        <option value="default">{t('settings.radiusDefault')}</option>
                        <option value="large">{t('settings.radiusLarge')}</option>
                      </UiSelect>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                    <h3 className="text-sm font-medium text-text-dark">
                      {t('settings.themeTone')}
                    </h3>
                    <p className="mt-1 text-xs text-text-muted">
                      {t('settings.themeToneDesc')}
                    </p>
                    <div className="mt-3">
                      <UiSelect
                        value={localThemeTonePreset}
                        onChange={(event) =>
                          setLocalThemeTonePreset(event.target.value as typeof localThemeTonePreset)
                        }
                        className="h-9 text-sm"
                      >
                        <option value="neutral">{t('settings.toneNeutral')}</option>
                        <option value="warm">{t('settings.toneWarm')}</option>
                        <option value="cool">{t('settings.toneCool')}</option>
                      </UiSelect>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                    <h3 className="text-sm font-medium text-text-dark">
                      {t('settings.edgeRoutingMode')}
                    </h3>
                    <p className="mt-1 text-xs text-text-muted">
                      {t('settings.edgeRoutingModeDesc')}
                    </p>
                    <div className="mt-3">
                      <UiSelect
                        value={localCanvasEdgeRoutingMode}
                        onChange={(event) =>
                          setLocalCanvasEdgeRoutingMode(
                            event.target.value as typeof localCanvasEdgeRoutingMode
                          )
                        }
                        className="h-9 text-sm"
                      >
                        <option value="spline">{t('settings.edgeRoutingSpline')}</option>
                        <option value="orthogonal">{t('settings.edgeRoutingOrthogonal')}</option>
                        <option value="smartOrthogonal">{t('settings.edgeRoutingSmartOrthogonal')}</option>
                      </UiSelect>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                    <h3 className="text-sm font-medium text-text-dark">
                      {t('settings.accentColor')}
                    </h3>
                    <p className="mt-1 text-xs text-text-muted">
                      {t('settings.accentColorDesc')}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <input
                        type="color"
                        value={localAccentColor}
                        onChange={(event) => setLocalAccentColor(event.target.value)}
                        className="h-9 w-12 rounded border border-border-dark bg-surface-dark p-1"
                      />
                      <input
                        value={localAccentColor}
                        onChange={(event) => setLocalAccentColor(event.target.value)}
                        placeholder="#3B82F6"
                        className="h-9 flex-1 rounded border border-border-dark bg-surface-dark px-3 text-sm text-text-dark outline-none placeholder:text-text-muted"
                      />
                      <button
                        type="button"
                        className="inline-flex h-9 items-center justify-center rounded border border-border-dark bg-surface-dark px-3 text-xs text-text-dark transition-colors hover:bg-bg-dark"
                        onClick={() => setLocalAccentColor('#3B82F6')}
                      >
                        {t('settings.resetAccentColor')}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end border-t border-border-dark px-6 py-4">
                  <button
                    onClick={handleSave}
                    className="rounded bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent/80"
                  >
                    {t('common.save')}
                  </button>
                </div>
              </>
            )}

            {activeCategory === 'general' && (
              <>
                <div className="px-6 py-5 border-b border-border-dark">
                  <h2 className="text-lg font-semibold text-text-dark">
                    {t('settings.general')}
                  </h2>
                  <p className="text-sm text-text-muted mt-1">
                    {t('settings.generalDesc')}
                  </p>
                </div>

                <div className="ui-scrollbar flex-1 space-y-4 overflow-y-auto p-6">
                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                    <div className="flex items-start gap-3">
                      <UiCheckbox
                        checked={localStoryboardGenKeepStyleConsistent}
                        onCheckedChange={(checked) => setLocalStoryboardGenKeepStyleConsistent(checked)}
                        className="mt-0.5"
                      />
                      <div>
                        <h3 className="text-sm font-medium text-text-dark">
                          {t('settings.storyboardGenKeepStyleConsistent')}
                        </h3>
                        <p className="mt-1 text-xs text-text-muted">
                          {t('settings.storyboardGenKeepStyleConsistentDesc')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                    <div className="flex items-start gap-3">
                      <UiCheckbox
                        checked={localIgnoreAtTagWhenCopyingAndGenerating}
                        onCheckedChange={(checked) =>
                          setLocalIgnoreAtTagWhenCopyingAndGenerating(checked)
                        }
                        className="mt-0.5"
                      />
                      <div>
                        <h3 className="text-sm font-medium text-text-dark">
                          {t('settings.ignoreAtTagWhenCopyingAndGenerating')}
                        </h3>
                        <p className="mt-1 text-xs text-text-muted">
                          {t('settings.ignoreAtTagWhenCopyingAndGeneratingDesc')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                    <div className="flex items-start gap-3">
                      <UiCheckbox
                        checked={localStoryboardGenDisableTextInImage}
                        onCheckedChange={(checked) => setLocalStoryboardGenDisableTextInImage(checked)}
                        className="mt-0.5"
                      />
                      <div>
                        <h3 className="text-sm font-medium text-text-dark">
                          {t('settings.storyboardGenDisableTextInImage')}
                        </h3>
                        <p className="mt-1 text-xs text-text-muted">
                          {t('settings.storyboardGenDisableTextInImageDesc')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                    <div className="flex items-start gap-3">
                      <UiCheckbox
                        checked={localUseUploadFilenameAsNodeTitle}
                        onCheckedChange={(checked) => setLocalUseUploadFilenameAsNodeTitle(checked)}
                        className="mt-0.5"
                      />
                      <div>
                        <h3 className="text-sm font-medium text-text-dark">
                          {t('settings.useUploadFilenameAsNodeTitle')}
                        </h3>
                        <p className="mt-1 text-xs text-text-muted">
                          {t('settings.useUploadFilenameAsNodeTitleDesc')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                    <div className="mb-3">
                      <h3 className="text-sm font-medium text-text-dark">
                        {t('settings.downloadPresetPaths')}
                      </h3>
                      <p className="mt-1 text-xs text-text-muted">
                        {t('settings.downloadPresetPathsDesc')}
                      </p>
                    </div>

                    <div className="mb-2 flex items-center gap-2">
                      <input
                        value={localDownloadPathInput}
                        onChange={(event) => setLocalDownloadPathInput(event.target.value)}
                        placeholder={t('settings.downloadPathPlaceholder')}
                        className="h-9 flex-1 rounded border border-border-dark bg-surface-dark px-3 text-sm text-text-dark outline-none placeholder:text-text-muted"
                      />
                      <button
                        type="button"
                        className="inline-flex h-9 items-center justify-center rounded border border-border-dark bg-surface-dark px-3 text-xs text-text-dark transition-colors hover:bg-bg-dark"
                        onClick={handleAddDownloadPathFromInput}
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" />
                        {t('settings.addPath')}
                      </button>
                      <button
                        type="button"
                        className="inline-flex h-9 items-center justify-center rounded border border-border-dark bg-surface-dark px-3 text-xs text-text-dark transition-colors hover:bg-bg-dark"
                        onClick={() => {
                          void handlePickDownloadPath();
                        }}
                      >
                        <FolderOpen className="mr-1 h-3.5 w-3.5" />
                        {t('settings.chooseFolder')}
                      </button>
                    </div>

                    <div className="space-y-1">
                      {localDownloadPresetPaths.length > 0 ? (
                        localDownloadPresetPaths.map((path) => (
                          <div
                            key={path}
                            className="flex items-center gap-2 rounded border border-border-dark bg-surface-dark px-2 py-1.5"
                          >
                            <span className="truncate text-xs text-text-dark">{path}</span>
                            <button
                              type="button"
                              className="ml-auto inline-flex h-6 w-6 items-center justify-center rounded text-text-muted transition-colors hover:bg-bg-dark hover:text-text-dark"
                              onClick={() => handleRemoveDownloadPath(path)}
                              title={t('common.delete')}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-text-muted">{t('settings.noDownloadPresetPaths')}</div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end border-t border-border-dark px-6 py-4">
                  <button
                    onClick={handleSave}
                    className="rounded bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent/80"
                  >
                    {t('common.save')}
                  </button>
                </div>
              </>
            )}

            {activeCategory === 'about' && (
              <>
                <div className="px-6 py-5 border-b border-border-dark">
                  <h2 className="text-lg font-semibold text-text-dark">
                    {t('settings.about')}
                  </h2>
                  <p className="text-sm text-text-muted mt-1">
                    {t('settings.aboutDesc')}
                  </p>
                </div>

                <div className="ui-scrollbar flex-1 space-y-4 overflow-y-auto p-6">
                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4">
                    <div className="flex items-start gap-4">
                      <img
                        src="/app-icon.png"
                        alt={t('settings.aboutAppName')}
                        className="h-14 w-14 rounded-lg border border-border-dark object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <a
                          href="https://space.bilibili.com/39337803"
                          target="_blank"
                          rel="noreferrer"
                          className="text-base font-semibold text-accent hover:underline"
                        >
                          {t('settings.aboutAppName')}
                        </a>
                        <p className="mt-1 text-sm text-text-muted">
                          {t('settings.aboutIntro')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4 space-y-2 text-sm">
                    <p className="text-text-dark">
                      {t('settings.aboutVersionLabel')}: <span className="text-text-muted">{appVersion || t('settings.aboutVersionUnknown')}</span>
                    </p>
                    <p className="text-text-dark">
                      {t('settings.aboutAuthorLabel')}:{' '}
                      <a
                        href="https://space.bilibili.com/39337803"
                        target="_blank"
                        rel="noreferrer"
                        className="text-accent hover:underline"
                      >
                        {t('settings.aboutAuthor')}
                      </a>
                    </p>
                    <p className="text-text-dark">
                      {t('settings.aboutRepositoryLabel')}:{' '}
                      <a
                        href="https://github.com/clown466/fenjingdashi"
                        target="_blank"
                        rel="noreferrer"
                        className="text-accent hover:underline break-all"
                      >
                        https://github.com/clown466/fenjingdashi
                      </a>
                    </p>
                  </div>

                  <div className="rounded-lg border border-border-dark bg-bg-dark p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <UiCheckbox
                        checked={localAutoCheckAppUpdateOnLaunch}
                        onCheckedChange={(checked) => setLocalAutoCheckAppUpdateOnLaunch(checked)}
                        className="mt-0.5"
                      />
                      <div>
                        <h3 className="text-sm font-medium text-text-dark">
                          {t('settings.autoCheckUpdateOnLaunch')}
                        </h3>
                        <p className="mt-1 text-xs text-text-muted">
                          {t('settings.autoCheckUpdateOnLaunchDesc')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <UiCheckbox
                        checked={localEnableUpdateDialog}
                        onCheckedChange={(checked) => setLocalEnableUpdateDialog(checked)}
                        className="mt-0.5"
                      />
                      <div>
                        <h3 className="text-sm font-medium text-text-dark">
                          {t('settings.enableUpdateDialog')}
                        </h3>
                        <p className="mt-1 text-xs text-text-muted">
                          {t('settings.enableUpdateDialogDesc')}
                        </p>
                      </div>
                    </div>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          void handleCheckUpdate();
                        }}
                        className="rounded border border-border-dark bg-surface-dark px-3 py-2 text-sm text-text-dark transition-colors hover:bg-bg-dark disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={checkUpdateStatus === 'checking'}
                      >
                        {checkUpdateStatus === 'checking'
                          ? t('settings.checkingUpdate')
                          : t('settings.checkUpdateNow')}
                      </button>
                      {checkUpdateStatus !== '' && (
                        <p className="mt-2 text-xs text-text-muted">
                          {checkUpdateStatus === 'has-update' && t('settings.checkUpdateHasUpdate')}
                          {checkUpdateStatus === 'up-to-date' && t('settings.checkUpdateUpToDate')}
                          {checkUpdateStatus === 'failed' && t('settings.checkUpdateFailed')}
                          {checkUpdateStatus === 'checking' && t('settings.checkingUpdate')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end border-t border-border-dark px-6 py-4">
                  <div className="flex gap-2">
                    <button
                      onClick={onClose}
                      className="rounded border border-border-dark px-4 py-2 text-sm font-medium text-text-dark transition-colors hover:bg-bg-dark"
                    >
                      {t('common.close')}
                    </button>
                    <button
                      onClick={handleSave}
                      className="rounded bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent/80"
                    >
                      {t('common.save')}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        {activeCategory === 'providers' && activeProviderTab === 'image' && !hideProviderGuidePopover && (
          <div
            className={`absolute top-0 bottom-0 left-[calc(50%+366px)] right-0 min-w-[240px] max-w-[380px] rounded-lg border border-border-dark bg-surface-dark/95 p-3 shadow-xl transition-opacity duration-200 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
          >
            <div className="markdown-body break-words text-xs leading-5 text-text-muted [&_a]:text-accent [&_blockquote]:border-l-2 [&_blockquote]:border-white/20 [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-white/10 [&_code]:px-1 [&_code]:py-0.5 [&_h1]:text-sm [&_h1]:font-semibold [&_h2]:text-xs [&_h2]:font-semibold [&_h3]:text-xs [&_h3]:font-semibold [&_hr]:border-white/10 [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-0 [&_p+_p]:mt-4 [&_pre]:overflow-auto [&_pre]:rounded-md [&_pre]:bg-black/30 [&_pre]:p-2 [&_ul]:list-disc [&_ul]:pl-4">
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkBreaks]}
                components={{
                  a: ({ href, children, ...props }) => (
                    <a
                      {...props}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(event) => {
                        event.preventDefault();
                        handleMarkdownLinkClick(href);
                      }}
                    >
                      {children}
                    </a>
                  ),
                }}
              >
                {providerGuideMarkdown}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
