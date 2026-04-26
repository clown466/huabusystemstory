import { describe, expect, it } from 'vitest';

import {
  createEmptyMediaConfig,
  resolveMediaModelConfig,
  type MediaModelConfigMap,
} from './modelInterfaceConfig';

describe('createEmptyMediaConfig', () => {
  it('creates an empty media config with the provided default base url', () => {
    expect(createEmptyMediaConfig('https://api.example.com')).toEqual({
      globalApiKey: '',
      globalBaseUrl: 'https://api.example.com',
      models: {},
    });
  });
});

describe('resolveMediaModelConfig', () => {
  it('uses per-model values before global values', () => {
    const config: MediaModelConfigMap = {
      globalApiKey: 'global-key',
      globalBaseUrl: 'https://global.example.com',
      models: {
        'image/nano-banana': {
          modelId: 'nano-banana-2',
          apiKey: 'model-key',
          baseUrl: 'https://model.example.com',
        },
      },
    };

    expect(
      resolveMediaModelConfig(config, 'image/nano-banana', {
        modelId: 'nano-banana',
        baseUrl: 'https://default.example.com',
      })
    ).toEqual({
      modelId: 'nano-banana-2',
      apiKey: 'model-key',
      baseUrl: 'https://model.example.com',
    });
  });

  it('falls back to global key and base url when model overrides are empty', () => {
    const config: MediaModelConfigMap = {
      globalApiKey: 'global-key',
      globalBaseUrl: 'https://global.example.com',
      models: {
        'chat/gemini-3-pro': {
          modelId: '',
          apiKey: '',
          baseUrl: '',
        },
      },
    };

    expect(
      resolveMediaModelConfig(config, 'chat/gemini-3-pro', {
        modelId: 'gemini-3-pro-preview',
        baseUrl: 'https://default.example.com',
      })
    ).toEqual({
      modelId: 'gemini-3-pro-preview',
      apiKey: 'global-key',
      baseUrl: 'https://global.example.com',
    });
  });

  it('falls back to defaults when no config exists', () => {
    expect(
      resolveMediaModelConfig(undefined, 'chat/gemini-3.1-pro', {
        modelId: 'gemini-3.1-pro-preview',
        baseUrl: 'https://default.example.com',
      })
    ).toEqual({
      modelId: 'gemini-3.1-pro-preview',
      apiKey: '',
      baseUrl: 'https://default.example.com',
    });
  });

  it('inherits the global base url when the model-level base url is empty', () => {
    const config: MediaModelConfigMap = {
      globalApiKey: 'global-key',
      globalBaseUrl: 'https://timeai.chat',
      models: {
        'chat/gemini-3-pro': {
          modelId: 'gemini-3-pro-preview',
          apiKey: '',
          baseUrl: '',
        },
      },
    };

    expect(
      resolveMediaModelConfig(config, 'chat/gemini-3-pro', {
        modelId: 'gemini-3-pro-preview',
        baseUrl: 'https://ai.comfly.chat',
      })
    ).toEqual({
      modelId: 'gemini-3-pro-preview',
      apiKey: 'global-key',
      baseUrl: 'https://timeai.chat',
    });
  });
});
