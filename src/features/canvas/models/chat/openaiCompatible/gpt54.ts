import { DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL } from '@/features/canvas/application/storyboardPlanning';

import type { ChatModelDefinition } from '../../types';

export const GPT_5_4_CHAT_MODEL_ID = 'chat/gpt-5.4';

export const chatModel: ChatModelDefinition = {
  id: GPT_5_4_CHAT_MODEL_ID,
  mediaType: 'chat',
  displayName: 'GPT-5.4',
  providerId: 'openai-compatible',
  providerLabel: 'Chat',
  defaultModelId: 'gpt-5.4',
  defaultBaseUrl: DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL,
  description: 'OpenAI flagship chat model via ai.comfly.chat.',
};
