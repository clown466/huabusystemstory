import { describe, expect, it } from 'vitest';

import {
  API_AGGREGATION_PROVIDER_PRESETS,
  findApiAggregationProviderPresetByBaseUrl,
} from './providerPresets';

describe('API_AGGREGATION_PROVIDER_PRESETS', () => {
  it('includes the built-in aggregation sites', () => {
    expect(API_AGGREGATION_PROVIDER_PRESETS.map((preset) => preset.id)).toEqual([
      'comfly',
      'timeai',
    ]);
  });
});

describe('findApiAggregationProviderPresetByBaseUrl', () => {
  it('matches a preset by normalized base url', () => {
    expect(findApiAggregationProviderPresetByBaseUrl('https://timeai.chat/')).toMatchObject({
      id: 'timeai',
      baseUrl: 'https://timeai.chat',
    });
  });

  it('returns null when no preset matches', () => {
    expect(findApiAggregationProviderPresetByBaseUrl('https://api.example.com')).toBeNull();
  });
});
