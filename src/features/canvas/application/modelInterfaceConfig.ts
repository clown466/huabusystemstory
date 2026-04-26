export interface MediaModelConfig {
  modelId: string;
  apiKey: string;
  baseUrl: string;
}

export interface MediaModelConfigMap {
  globalApiKey: string;
  globalBaseUrl: string;
  models: Record<string, MediaModelConfig>;
}

function normalizeTrimmed(value: string | null | undefined): string {
  return (value ?? '').trim();
}

function normalizeBaseUrl(value: string | null | undefined, fallback: string): string {
  const trimmed = normalizeTrimmed(value);
  if (!trimmed) {
    return fallback;
  }
  return trimmed.replace(/\/+$/, '');
}

export function createEmptyMediaConfig(defaultBaseUrl: string): MediaModelConfigMap {
  return {
    globalApiKey: '',
    globalBaseUrl: defaultBaseUrl,
    models: {},
  };
}

export function resolveMediaModelConfig(
  config: MediaModelConfigMap | undefined,
  modelKey: string,
  defaults: {
    modelId: string;
    baseUrl: string;
  }
): MediaModelConfig {
  const modelConfig = config?.models[modelKey];

  return {
    modelId: normalizeTrimmed(modelConfig?.modelId) || defaults.modelId,
    apiKey: normalizeTrimmed(modelConfig?.apiKey) || normalizeTrimmed(config?.globalApiKey),
    baseUrl: normalizeBaseUrl(
      normalizeTrimmed(modelConfig?.baseUrl) || normalizeTrimmed(config?.globalBaseUrl),
      defaults.baseUrl
    ),
  };
}
