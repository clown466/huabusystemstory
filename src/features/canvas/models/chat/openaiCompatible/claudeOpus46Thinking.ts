import { DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL } from '@/features/canvas/application/storyboardPlanning';

import type { ChatModelDefinition } from '../../types';

export const CLAUDE_OPUS_4_6_THINKING_CHAT_MODEL_ID = 'chat/claude-opus-4.6-thinking';

export const chatModel: ChatModelDefinition = {
  id: CLAUDE_OPUS_4_6_THINKING_CHAT_MODEL_ID,
  mediaType: 'chat',
  displayName: 'Claude Opus 4.6 Thinking',
  providerId: 'openai-compatible',
  providerLabel: 'Chat',
  defaultModelId: 'claude-opus-4-6-thinking',
  defaultBaseUrl: DEFAULT_STORYBOARD_PLAN_CHAT_BASE_URL,
  description: 'Anthropic reasoning-oriented flagship model via ai.comfly.chat.',
};
