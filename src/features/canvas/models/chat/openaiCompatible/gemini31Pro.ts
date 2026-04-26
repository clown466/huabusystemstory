import { DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL } from '@/features/canvas/application/storyboardPlanning';

import type { ChatModelDefinition } from '../../types';

export const GEMINI_3_1_PRO_CHAT_MODEL_ID = 'chat/gemini-3.1-pro';

export const chatModel: ChatModelDefinition = {
  id: GEMINI_3_1_PRO_CHAT_MODEL_ID,
  mediaType: 'chat',
  displayName: 'Gemini 3.1 Pro',
  providerId: 'openai-compatible',
  providerLabel: 'Chat',
  defaultModelId: 'gemini-3.1-pro-preview',
  defaultBaseUrl: DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL,
  description: 'OpenAI-compatible chat model for long-form text analysis.',
};
