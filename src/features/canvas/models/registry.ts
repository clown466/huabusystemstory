import type { ChatModelDefinition, ImageModelDefinition, ModelProviderDefinition } from './types';

const providerModules = import.meta.glob<{ provider: ModelProviderDefinition }>(
  './providers/*.ts',
  { eager: true }
);
const modelModules = import.meta.glob<{ imageModel: ImageModelDefinition }>(
  './image/**/*.ts',
  { eager: true }
);
const chatModelModules = import.meta.glob<{ chatModel: ChatModelDefinition }>(
  './chat/**/*.ts',
  { eager: true }
);

const providers: ModelProviderDefinition[] = Object.values(providerModules)
  .map((module) => module.provider)
  .filter((provider): provider is ModelProviderDefinition => Boolean(provider))
  .sort((a, b) => a.id.localeCompare(b.id));

const imageModels: ImageModelDefinition[] = Object.values(modelModules)
  .map((module) => module.imageModel)
  .filter((model): model is ImageModelDefinition => Boolean(model))
  .sort((a, b) => a.id.localeCompare(b.id));
const chatModels: ChatModelDefinition[] = Object.values(chatModelModules)
  .map((module) => module.chatModel)
  .filter((model): model is ChatModelDefinition => Boolean(model))
  .sort((a, b) => a.id.localeCompare(b.id));

const providerMap = new Map<string, ModelProviderDefinition>(
  providers.map((provider) => [provider.id, provider])
);
const imageModelMap = new Map<string, ImageModelDefinition>(
  imageModels.map((model) => [model.id, model])
);
const chatModelMap = new Map<string, ChatModelDefinition>(
  chatModels.map((model) => [model.id, model])
);

export const DEFAULT_IMAGE_MODEL_ID = 'ppio/gemini-3.1-flash';
export const DEFAULT_CHAT_MODEL_ID = 'chat/gemini-3-pro';

const imageModelAliasMap = new Map<string, string>([
  ['gemini-3.1-flash', DEFAULT_IMAGE_MODEL_ID],
  ['gemini-3.1-flash-edit', DEFAULT_IMAGE_MODEL_ID],
]);

export function listImageModels(): ImageModelDefinition[] {
  return imageModels;
}

export function listChatModels(): ChatModelDefinition[] {
  return chatModels;
}

export function listModelProviders(): ModelProviderDefinition[] {
  return providers;
}

export function getImageModel(modelId: string): ImageModelDefinition {
  const resolvedModelId = imageModelAliasMap.get(modelId) ?? modelId;
  return imageModelMap.get(resolvedModelId) ?? imageModelMap.get(DEFAULT_IMAGE_MODEL_ID)!;
}

export function getModelProvider(providerId: string): ModelProviderDefinition {
  return (
    providerMap.get(providerId) ?? {
      id: 'unknown',
      name: 'Unknown Provider',
      label: 'Unknown',
    }
  );
}

export function getChatModel(modelId: string): ChatModelDefinition {
  return chatModelMap.get(modelId) ?? chatModelMap.get(DEFAULT_CHAT_MODEL_ID)!;
}
