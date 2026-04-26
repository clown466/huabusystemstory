import { describe, expect, it } from 'vitest';

import {
  DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL,
  DEFAULT_STORYBOARD_PLAN_CHAT_MODEL,
  composeStoryboardPlanPrompt,
  normalizeStoryboardPlanChatConfig,
  resolveStoryboardPlanChatConfig,
  resolveStoryboardPlanFrameCount,
  resolveStoryboardPlanSystemPrompt,
} from './storyboardPlanning';

describe('composeStoryboardPlanPrompt', () => {
  it('wraps upstream article content into a neutral user prompt', () => {
    const prompt = composeStoryboardPlanPrompt(['第一段原文', '第二段原文']);

    expect(prompt).toContain('以下是待分析的原文内容：');
    expect(prompt).toContain('第一段原文\n\n第二段原文');
    expect(prompt).not.toContain('"storyboards"');
    expect(prompt).not.toContain('JSON');
  });

  it('drops empty segments from the final prompt', () => {
    const prompt = composeStoryboardPlanPrompt(['', '  原文内容  ']);

    expect(prompt).toContain('原文内容');
    expect(prompt).not.toContain('补充要求');
  });
});

describe('resolveStoryboardPlanFrameCount', () => {
  it('returns null for auto mode', () => {
    expect(resolveStoryboardPlanFrameCount('auto', 12)).toBeNull();
  });

  it('maps preset layouts to frame counts', () => {
    expect(resolveStoryboardPlanFrameCount('3x3', 0)).toBe(9);
    expect(resolveStoryboardPlanFrameCount('4x4', 0)).toBe(16);
    expect(resolveStoryboardPlanFrameCount('5x5', 0)).toBe(25);
  });

  it('uses bounded custom counts', () => {
    expect(resolveStoryboardPlanFrameCount('custom', 1)).toBe(1);
    expect(resolveStoryboardPlanFrameCount('custom', 120)).toBe(60);
  });
});

describe('normalizeStoryboardPlanChatConfig', () => {
  it('trims and normalizes chat settings', () => {
    expect(
      normalizeStoryboardPlanChatConfig({
        apiKey: '  sk-test  ',
        baseUrl: ' https://ai.comfly.chat/ ',
        model: ' gemini-3-pro-preview ',
      })
    ).toEqual({
      apiKey: 'sk-test',
      baseUrl: 'https://ai.comfly.chat',
      model: 'gemini-3-pro-preview',
    });
  });

  it('falls back to default base url and model when omitted', () => {
    expect(
      normalizeStoryboardPlanChatConfig({
        apiKey: '',
        baseUrl: '   ',
        model: '   ',
      })
    ).toEqual({
      apiKey: '',
      baseUrl: DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL,
      model: DEFAULT_STORYBOARD_PLAN_CHAT_MODEL,
    });
  });

  it('resolves model-specific config with global fallbacks', () => {
    expect(
      resolveStoryboardPlanChatConfig(
        {
          globalApiKey: 'global-key',
          globalBaseUrl: 'https://ai.comfly.chat',
          apiKey: '',
          baseUrl: '',
          model: '',
        },
        {
          baseUrl: 'https://fallback.example',
          model: 'gemini-3.1-pro-preview',
        }
      )
    ).toEqual({
      apiKey: 'global-key',
      baseUrl: 'https://ai.comfly.chat',
      model: 'gemini-3.1-pro-preview',
    });
  });
});

describe('resolveStoryboardPlanSystemPrompt', () => {
  it('builds the default storyboard planning prompt in auto mode', () => {
    const prompt = resolveStoryboardPlanSystemPrompt('', null);

    expect(prompt).toContain('你是一名专业影视分镜规划助手');
    expect(prompt).toContain('只能输出 JSON');
    expect(prompt).toContain('由模型根据文本内容自行判断分镜数量');
  });

  it('builds the default storyboard planning prompt with an exact count', () => {
    const prompt = resolveStoryboardPlanSystemPrompt('', 9);

    expect(prompt).toContain('严格输出 9 个分镜');
    expect(prompt).toContain('"storyboards"');
  });

  it('returns the trimmed custom system prompt when provided', () => {
    expect(resolveStoryboardPlanSystemPrompt('  这是什么小说？  ', null)).toBe('这是什么小说？');
  });
});
