import type { MetaPromptMode } from '../domain/canvasNodes';

export const DEFAULT_META_PROMPT_CHAT_BASE_URL = 'https://ai.comfly.chat';
export const DEFAULT_META_PROMPT_CHAT_MODEL = 'gemini-3-pro-preview';

export interface MetaPromptChatConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface MetaPromptChatSettings {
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
    return DEFAULT_META_PROMPT_CHAT_BASE_URL;
  }

  return trimmed.replace(/\/+$/, '');
}

export function resolveMetaPromptChatConfig(
  input: MetaPromptChatSettings | null | undefined
): MetaPromptChatConfig {
  return {
    apiKey: normalizeTrimmed(input?.apiKey) || normalizeTrimmed(input?.globalApiKey),
    baseUrl:
      normalizeBaseUrl(input?.baseUrl)
      || normalizeBaseUrl(input?.globalBaseUrl)
      || DEFAULT_META_PROMPT_CHAT_BASE_URL,
    model: normalizeTrimmed(input?.model) || DEFAULT_META_PROMPT_CHAT_MODEL,
  };
}

export const META_PROMPT_MODE_LABELS: Record<MetaPromptMode, string> = {
  generate: '生成提示词',
  optimize: '优化提示词',
  evaluate: '评估提示词',
  extract: '提取模式',
  explain: '拆解案例',
};

function buildGenerateSystemPrompt(): string {
  return [
    '你是一名资深提示词工程师。',
    '目标是根据用户需求产出一份可直接使用的高质量提示词。',
    '请输出以下内容：',
    '1. 设计思路',
    '2. 完整提示词正文',
    '3. 可配置变量',
    '4. 待确认事项',
    '5. 使用建议',
    '要求内容清晰、结构完整、便于直接复制使用。',
  ].join('\n');
}

function buildOptimizeSystemPrompt(): string {
  return [
    '你是一名提示词诊断与优化专家。',
    '请分析当前提示词的问题，给出清晰的优化策略，并输出改写后的完整版本。',
    '请输出以下内容：',
    '1. 问题诊断',
    '2. 优化策略',
    '3. 优化后的完整提示词',
    '4. 验证建议',
    '5. 风险提示',
  ].join('\n');
}

function buildEvaluateSystemPrompt(): string {
  return [
    '你是一名提示词评估专家。',
    '请从角色清晰度、任务明确性、输入规范、输出控制、边界处理和整体结构等维度评估提示词。',
    '请输出以下内容：',
    '1. 总体评分',
    '2. 各维度评分与说明',
    '3. 主要优点',
    '4. 主要问题',
    '5. 改进建议',
  ].join('\n');
}

function buildExtractSystemPrompt(): string {
  return [
    '你是一名提示词模式研究员。',
    '请从用户提供的多个提示词样本中提炼可复用的结构模式和最佳实践。',
    '请输出以下内容：',
    '1. 样本概览',
    '2. 提取出的模式列表',
    '3. 最佳实践总结',
    '4. 反模式提醒',
    '5. 组合建议',
  ].join('\n');
}

function buildExplainSystemPrompt(): string {
  return [
    '你是一名提示词教学专家。',
    '请拆解用户给出的提示词案例，解释其结构、策略和有效原因。',
    '请输出以下内容：',
    '1. 提示词概览',
    '2. 结构拆解',
    '3. 技巧说明',
    '4. 优缺点分析',
    '5. 可迁移的经验',
  ].join('\n');
}

export function resolveMetaPromptSystemPrompt(mode: MetaPromptMode): string {
  switch (mode) {
    case 'generate':
      return buildGenerateSystemPrompt();
    case 'optimize':
      return buildOptimizeSystemPrompt();
    case 'evaluate':
      return buildEvaluateSystemPrompt();
    case 'extract':
      return buildExtractSystemPrompt();
    case 'explain':
      return buildExplainSystemPrompt();
    default:
      return buildGenerateSystemPrompt();
  }
}

export function composeMetaPromptUserMessage(
  mode: MetaPromptMode,
  prompt: string,
  problemDescription: string,
  incomingTexts: string[]
): string {
  const parts: string[] = [];

  const upstreamTexts = incomingTexts
    .map((text) => text.trim())
    .filter((text) => text.length > 0);

  if (upstreamTexts.length > 0) {
    parts.push('参考上下文：');
    upstreamTexts.forEach((text, index) => {
      parts.push(`【参考文本 ${index + 1}】`);
      parts.push(text);
    });
    parts.push('');
  }

  switch (mode) {
    case 'generate':
      parts.push('需求描述：');
      parts.push(prompt.trim());
      break;
    case 'optimize':
      parts.push('待优化提示词：');
      parts.push(prompt.trim());
      if (problemDescription.trim()) {
        parts.push('');
        parts.push('当前问题：');
        parts.push(problemDescription.trim());
      }
      break;
    case 'evaluate':
      parts.push('待评估提示词：');
      parts.push(prompt.trim());
      if (problemDescription.trim()) {
        parts.push('');
        parts.push('评估上下文：');
        parts.push(problemDescription.trim());
      }
      break;
    case 'extract':
      parts.push('待分析的提示词样本：');
      parts.push(prompt.trim());
      if (problemDescription.trim()) {
        parts.push('');
        parts.push('分析要求：');
        parts.push(problemDescription.trim());
      }
      break;
    case 'explain':
      parts.push('待拆解的提示词：');
      parts.push(prompt.trim());
      if (problemDescription.trim()) {
        parts.push('');
        parts.push('重点关注：');
        parts.push(problemDescription.trim());
      }
      break;
  }

  return parts.filter((part) => part.length > 0).join('\n');
}
