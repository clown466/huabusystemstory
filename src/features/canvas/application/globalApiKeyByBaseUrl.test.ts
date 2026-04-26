import { describe, expect, it } from 'vitest';

import {
  assignGlobalApiKeyForBaseUrl,
  normalizeGlobalApiKeysByBaseUrl,
  resolveGlobalApiKeyForBaseUrl,
} from './globalApiKeyByBaseUrl';

describe('normalizeGlobalApiKeysByBaseUrl', () => {
  it('normalizes base urls and trims api keys', () => {
    expect(
      normalizeGlobalApiKeysByBaseUrl({
        ' https://ai.comfly.chat/ ': ' sk-comfly ',
        'https://timeai.chat/': ' sk-timeai ',
      })
    ).toEqual({
      'https://ai.comfly.chat': 'sk-comfly',
      'https://timeai.chat': 'sk-timeai',
    });
  });
});

describe('resolveGlobalApiKeyForBaseUrl', () => {
  it('returns the api key associated with the normalized base url', () => {
    expect(
      resolveGlobalApiKeyForBaseUrl(
        {
          'https://ai.comfly.chat': 'sk-comfly',
          'https://timeai.chat': 'sk-timeai',
        },
        'https://timeai.chat/'
      )
    ).toBe('sk-timeai');
  });

  it('returns an empty string when no mapping exists', () => {
    expect(resolveGlobalApiKeyForBaseUrl({}, 'https://api.example.com')).toBe('');
  });
});

describe('assignGlobalApiKeyForBaseUrl', () => {
  it('stores the api key under the normalized base url', () => {
    expect(assignGlobalApiKeyForBaseUrl({}, 'https://timeai.chat/', ' sk-timeai ')).toEqual({
      'https://timeai.chat': 'sk-timeai',
    });
  });

  it('preserves existing mappings when assigning a different base url', () => {
    expect(
      assignGlobalApiKeyForBaseUrl(
        {
          'https://ai.comfly.chat': 'sk-comfly',
        },
        'https://timeai.chat',
        'sk-timeai'
      )
    ).toEqual({
      'https://ai.comfly.chat': 'sk-comfly',
      'https://timeai.chat': 'sk-timeai',
    });
  });
});
