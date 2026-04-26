import { beforeEach, describe, expect, it } from 'vitest';

import { useSettingsStore } from './settingsStore';

describe('useSettingsStore model config overrides', () => {
  beforeEach(() => {
    useSettingsStore.setState({
      chatModelConfigs: {},
      imageModelConfigs: {},
      chatGlobalBaseUrl: 'https://timeai.chat',
      imageGlobalBaseUrl: 'https://timeai.chat',
    });
  });

  it('keeps an empty chat model baseUrl override when cleared by the user', () => {
    useSettingsStore.getState().setChatModelConfig('chat/gemini-3-pro', {
      modelId: 'gemini-3-pro-preview',
      apiKey: '',
      baseUrl: '',
    });

    expect(useSettingsStore.getState().chatModelConfigs['chat/gemini-3-pro']).toMatchObject({
      modelId: 'gemini-3-pro-preview',
      apiKey: '',
      baseUrl: '',
    });
  });

  it('keeps an empty image model baseUrl override when cleared by the user', () => {
    useSettingsStore.getState().setImageModelConfig('ppio/gemini-3.1-flash', {
      modelId: 'gemini-3.1-flash',
      apiKey: '',
      baseUrl: '',
    });

    expect(useSettingsStore.getState().imageModelConfigs['ppio/gemini-3.1-flash']).toMatchObject({
      modelId: 'gemini-3.1-flash',
      apiKey: '',
      baseUrl: '',
    });
  });
});
