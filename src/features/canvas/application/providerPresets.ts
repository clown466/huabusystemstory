export interface ApiAggregationProviderPreset {
  id: string;
  label: string;
  baseUrl: string;
  description: string;
  supports: Array<'chat' | 'image' | 'video' | 'music'>;
}

export const API_AGGREGATION_PROVIDER_PRESETS: ApiAggregationProviderPreset[] = [
  {
    id: 'comfly',
    label: 'Comfly',
    baseUrl: 'https://ai.comfly.chat',
    description: 'OpenAI 兼容聚合站，适合统一配置 Chat / Image / Video / Music。',
    supports: ['chat', 'image', 'video', 'music'],
  },
  {
    id: 'timeai',
    label: 'TimeAI',
    baseUrl: 'https://timeai.chat',
    description: 'OpenAI 兼容聚合站，可通过不同模型 ID 切换 Chat / Image / Video / Music。',
    supports: ['chat', 'image', 'video', 'music'],
  },
];

function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, '').toLowerCase();
}

export function findApiAggregationProviderPresetByBaseUrl(
  baseUrl: string
): ApiAggregationProviderPreset | null {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl);
  if (!normalizedBaseUrl) {
    return null;
  }

  return (
    API_AGGREGATION_PROVIDER_PRESETS.find(
      (preset) => normalizeBaseUrl(preset.baseUrl) === normalizedBaseUrl
    ) ?? null
  );
}
