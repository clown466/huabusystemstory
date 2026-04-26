export const DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL = 'https://ai.comfly.chat';
export const DEFAULT_STORYBOARD_PLAN_CHAT_MODEL = 'gemini-3-pro-preview';
export const STORYBOARD_PLAN_LAYOUT_PRESETS = ['auto', '3x3', '4x4', '5x5', 'custom'] as const;
export const MIN_STORYBOARD_PLAN_FRAME_COUNT = 1;
export const MAX_STORYBOARD_PLAN_FRAME_COUNT = 60;

export type StoryboardPlanLayoutPreset = (typeof STORYBOARD_PLAN_LAYOUT_PRESETS)[number];

export interface StoryboardPlanChatConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface StoryboardPlanChatSettings {
  globalApiKey?: string | null;
  globalBaseUrl?: string | null;
  apiKey?: string | null;
  baseUrl?: string | null;
  model?: string | null;
}

function normalizeTrimmed(value: string | null | undefined): string {
  return (value ?? '').trim();
}

function normalizeBaseUrl(value: string | null | undefined): string {
  const trimmed = normalizeTrimmed(value);
  if (!trimmed) {
    return DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL;
  }

  return trimmed.replace(/\/+$/, '');
}

function normalizeModel(value: string | null | undefined): string {
  const trimmed = normalizeTrimmed(value);
  return trimmed || DEFAULT_STORYBOARD_PLAN_CHAT_MODEL;
}

function buildDefaultStoryboardPlanSystemPrompt(frameCount: number | null): string {
  const frameCountInstruction = frameCount === null
    ? '由模型根据文本内容自行判断分镜数量，但必须保证叙事完整，不要重复镜头。'
    : `严格输出 ${frameCount} 个分镜，不多也不少。`;

  return [
    '你是一名专业影视分镜规划助手。',
    '请把用户提供的文章内容拆解成可执行的中文分镜规划结果，并只输出 JSON。',
    '输出要求：',
    '1. 只能输出 JSON，不要输出 Markdown，不要补充解释。',
    '2. 顶层结构必须为 {"summary": string, "storyboards": array}。',
    '3. 每个 storyboard 项必须包含 index、title、scene、subject、action、emotion、shot、prompt 字段。',
    `4. ${frameCountInstruction}`,
    '5. 可以做克制的补全，但不能脱离原文主线。',
    '6. prompt 字段用于后续 AI 出图，应写成简洁明确的中文画面描述。',
    'JSON 示例：',
    '{',
    '  "summary": "一句话概括这一段剧情的分镜重点",',
    '  "storyboards": [',
    '    {',
    '      "index": 1,',
    '      "title": "分镜标题",',
    '      "scene": "场景环境",',
    '      "subject": "主体人物或核心对象",',
    '      "action": "动作与事件推进",',
    '      "emotion": "情绪或氛围",',
    '      "shot": "景别、机位或镜头语言",',
    '      "prompt": "用于后续出图的精炼画面提示词"',
    '    }',
    '  ]',
    '}',
  ].join('\n');
}

export function normalizeStoryboardPlanChatConfig(
  input: Partial<StoryboardPlanChatConfig> | null | undefined
): StoryboardPlanChatConfig {
  return {
    apiKey: normalizeTrimmed(input?.apiKey),
    baseUrl: normalizeBaseUrl(input?.baseUrl),
    model: normalizeModel(input?.model),
  };
}

export function resolveStoryboardPlanChatConfig(
  input: StoryboardPlanChatSettings | null | undefined,
  defaults?: Partial<StoryboardPlanChatConfig>
): StoryboardPlanChatConfig {
  return normalizeStoryboardPlanChatConfig({
    apiKey: normalizeTrimmed(input?.apiKey) || normalizeTrimmed(input?.globalApiKey),
    baseUrl:
      normalizeTrimmed(input?.baseUrl)
      || normalizeTrimmed(input?.globalBaseUrl)
      || defaults?.baseUrl,
    model: normalizeTrimmed(input?.model) || defaults?.model,
  });
}

export function clampStoryboardPlanFrameCount(frameCount: number): number {
  return Math.min(
    MAX_STORYBOARD_PLAN_FRAME_COUNT,
    Math.max(MIN_STORYBOARD_PLAN_FRAME_COUNT, Math.round(frameCount))
  );
}

export function resolveStoryboardPlanSystemPrompt(
  systemPrompt: string,
  frameCount: number | null
): string {
  const trimmed = systemPrompt.trim();
  return trimmed || buildDefaultStoryboardPlanSystemPrompt(frameCount);
}

export function resolveStoryboardPlanFrameCount(
  layoutPreset: StoryboardPlanLayoutPreset,
  customFrameCount: number
): number | null {
  if (layoutPreset === 'auto') {
    return null;
  }

  if (layoutPreset === '3x3') {
    return 9;
  }

  if (layoutPreset === '4x4') {
    return 16;
  }

  if (layoutPreset === '5x5') {
    return 25;
  }

  return clampStoryboardPlanFrameCount(customFrameCount);
}

export function composeStoryboardPlanPrompt(upstreamTexts: string[]): string {
  const articleContent = upstreamTexts
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0)
    .join('\n\n');

  return ['以下是待分析的原文内容：', articleContent]
    .filter((section) => section.length > 0)
    .join('\n\n');
}
