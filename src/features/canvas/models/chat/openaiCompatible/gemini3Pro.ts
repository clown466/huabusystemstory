import {
  DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL,
  DEFAULT_STORYBOARD_PLAN_CHAT_MODEL,
} from '@/features/canvas/application/storyboardPlanning';

import type { ChatModelDefinition } from '../../types';

export const GEMINI_3_PRO_CHAT_MODEL_ID = 'chat/gemini-3-pro';

export const chatModel: ChatModelDefinition = {
  id: GEMINI_3_PRO_CHAT_MODEL_ID,
  mediaType: 'chat',
  displayName: 'Gemini 3 Pro',
  providerId: 'openai-compatible',
  providerLabel: 'Chat',
  defaultModelId: DEFAULT_STORYBOARD_PLAN_CHAT_MODEL,
  defaultBaseUrl: DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL,
  description: 'OpenAI-compatible chat model for storyboard planning.',
};
