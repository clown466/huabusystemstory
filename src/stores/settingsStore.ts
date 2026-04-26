import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import {
  assignGlobalApiKeyForBaseUrl,
  normalizeGlobalApiKeysByBaseUrl,
  resolveGlobalApiKeyForBaseUrl,
  type GlobalApiKeysByBaseUrl,
} from '@/features/canvas/application/globalApiKeyByBaseUrl';
import {
  DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL,
  DEFAULT_STORYBOARD_PLAN_CHAT_MODEL,
} from '@/features/canvas/application/storyboardPlanning';

export type UiRadiusPreset = 'compact' | 'default' | 'large';
export type ThemeTonePreset = 'neutral' | 'warm' | 'cool';
export type CanvasEdgeRoutingMode = 'spline' | 'orthogonal' | 'smartOrthogonal';
export type ProviderApiKeys = Record<string, string>;
export type ChatModelConfig = {
  modelId: string;
  apiKey: string;
  baseUrl: string;
};
export type ImageModelConfig = {
  modelId: string;
  apiKey: string;
  baseUrl: string;
};
export const DEFAULT_GRSAI_NANO_BANANA_PRO_MODEL = 'nano-banana-pro';

interface SettingsState {
  apiKeys: ProviderApiKeys;
  chatGlobalApiKey: string;
  chatGlobalBaseUrl: string;
  chatGlobalApiKeysByBaseUrl: GlobalApiKeysByBaseUrl;
  chatModelConfigs: Record<string, ChatModelConfig>;
  imageGlobalApiKey: string;
  imageGlobalBaseUrl: string;
  imageGlobalApiKeysByBaseUrl: GlobalApiKeysByBaseUrl;
  imageModelConfigs: Record<string, ImageModelConfig>;
  grsaiNanoBananaProModel: string;
  hideProviderGuidePopover: boolean;
  downloadPresetPaths: string[];
  useUploadFilenameAsNodeTitle: boolean;
  storyboardGenKeepStyleConsistent: boolean;
  storyboardGenDisableTextInImage: boolean;
  ignoreAtTagWhenCopyingAndGenerating: boolean;
  uiRadiusPreset: UiRadiusPreset;
  themeTonePreset: ThemeTonePreset;
  accentColor: string;
  canvasEdgeRoutingMode: CanvasEdgeRoutingMode;
  autoCheckAppUpdateOnLaunch: boolean;
  enableUpdateDialog: boolean;
  setProviderApiKey: (providerId: string, key: string) => void;
  setChatGlobalApiKey: (key: string) => void;
  setChatGlobalBaseUrl: (baseUrl: string) => void;
  setChatGlobalApiKeysByBaseUrl: (mappings: GlobalApiKeysByBaseUrl) => void;
  setChatModelConfig: (modelId: string, config: Partial<ChatModelConfig>) => void;
  setImageGlobalApiKey: (key: string) => void;
  setImageGlobalBaseUrl: (baseUrl: string) => void;
  setImageGlobalApiKeysByBaseUrl: (mappings: GlobalApiKeysByBaseUrl) => void;
  setImageModelConfig: (modelId: string, config: Partial<ImageModelConfig>) => void;
  setGrsaiNanoBananaProModel: (model: string) => void;
  setHideProviderGuidePopover: (hide: boolean) => void;
  setDownloadPresetPaths: (paths: string[]) => void;
  setUseUploadFilenameAsNodeTitle: (enabled: boolean) => void;
  setStoryboardGenKeepStyleConsistent: (enabled: boolean) => void;
  setStoryboardGenDisableTextInImage: (enabled: boolean) => void;
  setIgnoreAtTagWhenCopyingAndGenerating: (enabled: boolean) => void;
  setUiRadiusPreset: (preset: UiRadiusPreset) => void;
  setThemeTonePreset: (preset: ThemeTonePreset) => void;
  setAccentColor: (color: string) => void;
  setCanvasEdgeRoutingMode: (mode: CanvasEdgeRoutingMode) => void;
  setAutoCheckAppUpdateOnLaunch: (enabled: boolean) => void;
  setEnableUpdateDialog: (enabled: boolean) => void;
}

const HEX_COLOR_PATTERN = /^#?[0-9a-fA-F]{6}$/;

function normalizeHexColor(input: string): string {
  const trimmed = input.trim();
  if (!HEX_COLOR_PATTERN.test(trimmed)) {
    return '#3B82F6';
  }
  return trimmed.startsWith('#') ? trimmed.toUpperCase() : `#${trimmed.toUpperCase()}`;
}

function normalizeApiKey(input: string): string {
  return input.trim();
}

function normalizeBaseUrl(input: string | null | undefined): string {
  const trimmed = (input ?? '').trim();
  if (!trimmed) {
    return DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL;
  }
  return trimmed.replace(/\/+$/, '');
}

function normalizeOptionalBaseUrl(input: string | null | undefined): string {
  const trimmed = (input ?? '').trim();
  if (!trimmed) {
    return '';
  }
  return trimmed.replace(/\/+$/, '');
}

function normalizeChatModelConfig(
  modelId: string,
  input?: Partial<ChatModelConfig> | null
): ChatModelConfig {
  return {
    modelId: (input?.modelId ?? modelId).trim() || modelId || DEFAULT_STORYBOARD_PLAN_CHAT_MODEL,
    apiKey: normalizeApiKey(input?.apiKey ?? ''),
    baseUrl: normalizeOptionalBaseUrl(input?.baseUrl),
  };
}

function normalizeImageModelConfig(
  modelId: string,
  input?: Partial<ImageModelConfig> | null
): ImageModelConfig {
  return {
    modelId: (input?.modelId ?? modelId).trim() || modelId,
    apiKey: normalizeApiKey(input?.apiKey ?? ''),
    baseUrl: normalizeOptionalBaseUrl(input?.baseUrl),
  };
}

function normalizeChatModelConfigs(
  input: Record<string, Partial<ChatModelConfig>> | null | undefined
): Record<string, ChatModelConfig> {
  if (!input) {
    return {};
  }

  return Object.entries(input).reduce<Record<string, ChatModelConfig>>((acc, [id, config]) => {
    const normalizedId = id.trim();
    if (!normalizedId) {
      return acc;
    }

    acc[normalizedId] = normalizeChatModelConfig(normalizedId, config);
    return acc;
  }, {});
}

function normalizeImageModelConfigs(
  input: Record<string, Partial<ImageModelConfig>> | null | undefined
): Record<string, ImageModelConfig> {
  if (!input) {
    return {};
  }

  return Object.entries(input).reduce<Record<string, ImageModelConfig>>((acc, [id, config]) => {
    const normalizedId = id.trim();
    if (!normalizedId) {
      return acc;
    }

    acc[normalizedId] = normalizeImageModelConfig(normalizedId, config);
    return acc;
  }, {});
}

function clearImplicitDefaultBaseUrlOverrides<T extends { apiKey: string; baseUrl: string }>(
  configs: Record<string, T>,
  globalBaseUrl: string
): Record<string, T> {
  const normalizedGlobalBaseUrl = normalizeBaseUrl(globalBaseUrl);

  return Object.entries(configs).reduce<Record<string, T>>((acc, [id, config]) => {
    const normalizedModelBaseUrl = normalizeOptionalBaseUrl(config.baseUrl);
    const shouldDropBaseUrlOverride =
      normalizedModelBaseUrl === DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL
      && normalizedGlobalBaseUrl !== DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL
      && normalizeApiKey(config.apiKey) === '';

    acc[id] = shouldDropBaseUrlOverride
      ? {
          ...config,
          baseUrl: '',
        }
      : config;

    return acc;
  }, {});
}

function normalizeGrsaiNanoBananaProModel(input: string | null | undefined): string {
  const trimmed = (input ?? '').trim().toLowerCase();
  if (trimmed === DEFAULT_GRSAI_NANO_BANANA_PRO_MODEL || trimmed.startsWith('nano-banana-pro-')) {
    return trimmed;
  }
  return DEFAULT_GRSAI_NANO_BANANA_PRO_MODEL;
}

function normalizeCanvasEdgeRoutingMode(
  input: CanvasEdgeRoutingMode | string | null | undefined
): CanvasEdgeRoutingMode {
  if (input === 'orthogonal' || input === 'smartOrthogonal' || input === 'spline') {
    return input;
  }
  return 'spline';
}

function normalizeApiKeys(input: ProviderApiKeys | null | undefined): ProviderApiKeys {
  if (!input) {
    return {};
  }

  return Object.entries(input).reduce<ProviderApiKeys>((acc, [providerId, key]) => {
    const normalizedProviderId = providerId.trim();
    if (!normalizedProviderId) {
      return acc;
    }

    acc[normalizedProviderId] = normalizeApiKey(key);
    return acc;
  }, {});
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      apiKeys: {},
      chatGlobalApiKey: '',
      chatGlobalBaseUrl: DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL,
      chatGlobalApiKeysByBaseUrl: {},
      chatModelConfigs: {},
      imageGlobalApiKey: '',
      imageGlobalBaseUrl: DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL,
      imageGlobalApiKeysByBaseUrl: {},
      imageModelConfigs: {},
      grsaiNanoBananaProModel: DEFAULT_GRSAI_NANO_BANANA_PRO_MODEL,
      hideProviderGuidePopover: false,
      downloadPresetPaths: [],
      useUploadFilenameAsNodeTitle: true,
      storyboardGenKeepStyleConsistent: true,
      storyboardGenDisableTextInImage: true,
      ignoreAtTagWhenCopyingAndGenerating: true,
      uiRadiusPreset: 'default',
      themeTonePreset: 'neutral',
      accentColor: '#3B82F6',
      canvasEdgeRoutingMode: 'spline',
      autoCheckAppUpdateOnLaunch: true,
      enableUpdateDialog: true,
      setProviderApiKey: (providerId, key) =>
        set((state) => ({
          apiKeys: {
            ...state.apiKeys,
            [providerId]: normalizeApiKey(key),
          },
        })),
      setChatGlobalApiKey: (chatGlobalApiKey) =>
        set((state) => {
          const normalizedApiKey = normalizeApiKey(chatGlobalApiKey);
          return {
            chatGlobalApiKey: normalizedApiKey,
            chatGlobalApiKeysByBaseUrl: assignGlobalApiKeyForBaseUrl(
              state.chatGlobalApiKeysByBaseUrl,
              state.chatGlobalBaseUrl,
              normalizedApiKey
            ),
          };
        }),
      setChatGlobalBaseUrl: (chatGlobalBaseUrl) =>
        set((state) => {
          const normalizedBaseUrl = normalizeBaseUrl(chatGlobalBaseUrl);
          return {
            chatGlobalBaseUrl: normalizedBaseUrl,
            chatGlobalApiKey: resolveGlobalApiKeyForBaseUrl(
              state.chatGlobalApiKeysByBaseUrl,
              normalizedBaseUrl
            ),
          };
        }),
      setChatGlobalApiKeysByBaseUrl: (mappings) =>
        set((state) => {
          const normalizedMappings = normalizeGlobalApiKeysByBaseUrl(mappings);
          return {
            chatGlobalApiKeysByBaseUrl: normalizedMappings,
            chatGlobalApiKey: resolveGlobalApiKeyForBaseUrl(
              normalizedMappings,
              state.chatGlobalBaseUrl
            ),
          };
        }),
      setChatModelConfig: (modelId, config) =>
        set((state) => ({
          chatModelConfigs: {
            ...state.chatModelConfigs,
            [modelId]: normalizeChatModelConfig(modelId, {
              ...state.chatModelConfigs[modelId],
              ...config,
            }),
          },
        })),
      setImageGlobalApiKey: (imageGlobalApiKey) =>
        set((state) => {
          const normalizedApiKey = normalizeApiKey(imageGlobalApiKey);
          return {
            imageGlobalApiKey: normalizedApiKey,
            imageGlobalApiKeysByBaseUrl: assignGlobalApiKeyForBaseUrl(
              state.imageGlobalApiKeysByBaseUrl,
              state.imageGlobalBaseUrl,
              normalizedApiKey
            ),
          };
        }),
      setImageGlobalBaseUrl: (imageGlobalBaseUrl) =>
        set((state) => {
          const normalizedBaseUrl = normalizeBaseUrl(imageGlobalBaseUrl);
          return {
            imageGlobalBaseUrl: normalizedBaseUrl,
            imageGlobalApiKey: resolveGlobalApiKeyForBaseUrl(
              state.imageGlobalApiKeysByBaseUrl,
              normalizedBaseUrl
            ),
          };
        }),
      setImageGlobalApiKeysByBaseUrl: (mappings) =>
        set((state) => {
          const normalizedMappings = normalizeGlobalApiKeysByBaseUrl(mappings);
          return {
            imageGlobalApiKeysByBaseUrl: normalizedMappings,
            imageGlobalApiKey: resolveGlobalApiKeyForBaseUrl(
              normalizedMappings,
              state.imageGlobalBaseUrl
            ),
          };
        }),
      setImageModelConfig: (modelId, config) =>
        set((state) => ({
          imageModelConfigs: {
            ...state.imageModelConfigs,
            [modelId]: normalizeImageModelConfig(modelId, {
              ...state.imageModelConfigs[modelId],
              ...config,
            }),
          },
        })),
      setGrsaiNanoBananaProModel: (model) =>
        set({
          grsaiNanoBananaProModel: normalizeGrsaiNanoBananaProModel(model),
        }),
      setHideProviderGuidePopover: (hide) => set({ hideProviderGuidePopover: hide }),
      setDownloadPresetPaths: (paths) => {
        const uniquePaths = Array.from(
          new Set(paths.map((path) => path.trim()).filter((path) => path.length > 0))
        ).slice(0, 8);
        set({ downloadPresetPaths: uniquePaths });
      },
      setUseUploadFilenameAsNodeTitle: (enabled) => set({ useUploadFilenameAsNodeTitle: enabled }),
      setStoryboardGenKeepStyleConsistent: (enabled) =>
        set({ storyboardGenKeepStyleConsistent: enabled }),
      setStoryboardGenDisableTextInImage: (enabled) =>
        set({ storyboardGenDisableTextInImage: enabled }),
      setIgnoreAtTagWhenCopyingAndGenerating: (enabled) =>
        set({ ignoreAtTagWhenCopyingAndGenerating: enabled }),
      setUiRadiusPreset: (uiRadiusPreset) => set({ uiRadiusPreset }),
      setThemeTonePreset: (themeTonePreset) => set({ themeTonePreset }),
      setAccentColor: (color) => set({ accentColor: normalizeHexColor(color) }),
      setCanvasEdgeRoutingMode: (canvasEdgeRoutingMode) =>
        set({ canvasEdgeRoutingMode: normalizeCanvasEdgeRoutingMode(canvasEdgeRoutingMode) }),
      setAutoCheckAppUpdateOnLaunch: (enabled) => set({ autoCheckAppUpdateOnLaunch: enabled }),
      setEnableUpdateDialog: (enabled) => set({ enableUpdateDialog: enabled }),
    }),
    {
      name: 'settings-storage',
      version: 10,
      migrate: (persistedState: unknown) => {
        const state = (persistedState ?? {}) as {
          apiKey?: string;
          apiKeys?: ProviderApiKeys;
          chatGlobalApiKey?: string;
          chatGlobalBaseUrl?: string;
          chatGlobalApiKeysByBaseUrl?: GlobalApiKeysByBaseUrl;
          chatModelConfigs?: Record<string, Partial<ChatModelConfig>>;
          imageGlobalApiKey?: string;
          imageGlobalBaseUrl?: string;
          imageGlobalApiKeysByBaseUrl?: GlobalApiKeysByBaseUrl;
          imageModelConfigs?: Record<string, Partial<ImageModelConfig>>;
          ignoreAtTagWhenCopyingAndGenerating?: boolean;
          grsaiNanoBananaProModel?: string;
          hideProviderGuidePopover?: boolean;
          canvasEdgeRoutingMode?: CanvasEdgeRoutingMode | string;
          autoCheckAppUpdateOnLaunch?: boolean;
          enableUpdateDialog?: boolean;
        };

        const migratedApiKeys = normalizeApiKeys(state.apiKeys);
        const chatGlobalBaseUrl = normalizeBaseUrl(state.chatGlobalBaseUrl);
        const imageGlobalBaseUrl = normalizeBaseUrl(state.imageGlobalBaseUrl);
        const chatModelConfigs = clearImplicitDefaultBaseUrlOverrides(
          normalizeChatModelConfigs(state.chatModelConfigs),
          chatGlobalBaseUrl
        );
        const imageModelConfigs = clearImplicitDefaultBaseUrlOverrides(
          normalizeImageModelConfigs(state.imageModelConfigs),
          imageGlobalBaseUrl
        );
        const chatGlobalApiKeysByBaseUrl = assignGlobalApiKeyForBaseUrl(
          normalizeGlobalApiKeysByBaseUrl(state.chatGlobalApiKeysByBaseUrl),
          chatGlobalBaseUrl,
          state.chatGlobalApiKey ?? ''
        );
        const imageGlobalApiKeysByBaseUrl = assignGlobalApiKeyForBaseUrl(
          normalizeGlobalApiKeysByBaseUrl(state.imageGlobalApiKeysByBaseUrl),
          imageGlobalBaseUrl,
          state.imageGlobalApiKey ?? ''
        );
        const ignoreAtTagWhenCopyingAndGenerating =
          state.ignoreAtTagWhenCopyingAndGenerating ?? true;
        if (Object.keys(migratedApiKeys).length > 0) {
          return {
            ...(persistedState as object),
            apiKeys: migratedApiKeys,
            chatGlobalApiKey: resolveGlobalApiKeyForBaseUrl(
              chatGlobalApiKeysByBaseUrl,
              chatGlobalBaseUrl
            ),
            chatGlobalBaseUrl,
            chatGlobalApiKeysByBaseUrl,
            chatModelConfigs,
            imageGlobalApiKey: resolveGlobalApiKeyForBaseUrl(
              imageGlobalApiKeysByBaseUrl,
              imageGlobalBaseUrl
            ),
            imageGlobalBaseUrl,
            imageGlobalApiKeysByBaseUrl,
            imageModelConfigs,
            ignoreAtTagWhenCopyingAndGenerating,
            grsaiNanoBananaProModel: normalizeGrsaiNanoBananaProModel(
              state.grsaiNanoBananaProModel
            ),
            hideProviderGuidePopover: state.hideProviderGuidePopover ?? false,
            canvasEdgeRoutingMode: normalizeCanvasEdgeRoutingMode(state.canvasEdgeRoutingMode),
            autoCheckAppUpdateOnLaunch: state.autoCheckAppUpdateOnLaunch ?? true,
            enableUpdateDialog: state.enableUpdateDialog ?? true,
          };
        }

        return {
          ...(persistedState as object),
          apiKeys: state.apiKey ? { ppio: normalizeApiKey(state.apiKey) } : {},
          chatGlobalApiKey: resolveGlobalApiKeyForBaseUrl(
            chatGlobalApiKeysByBaseUrl,
            chatGlobalBaseUrl
          ),
          chatGlobalBaseUrl,
          chatGlobalApiKeysByBaseUrl,
          chatModelConfigs,
          imageGlobalApiKey: resolveGlobalApiKeyForBaseUrl(
            imageGlobalApiKeysByBaseUrl,
            imageGlobalBaseUrl
          ),
          imageGlobalBaseUrl,
          imageGlobalApiKeysByBaseUrl,
          imageModelConfigs,
          ignoreAtTagWhenCopyingAndGenerating,
          grsaiNanoBananaProModel: normalizeGrsaiNanoBananaProModel(
            state.grsaiNanoBananaProModel
          ),
          hideProviderGuidePopover: state.hideProviderGuidePopover ?? false,
          canvasEdgeRoutingMode: normalizeCanvasEdgeRoutingMode(state.canvasEdgeRoutingMode),
          autoCheckAppUpdateOnLaunch: state.autoCheckAppUpdateOnLaunch ?? true,
          enableUpdateDialog: state.enableUpdateDialog ?? true,
        };
      },
    }
  )
);
