export type GlobalApiKeysByBaseUrl = Record<string, string>;

export function normalizeGlobalApiKeyBaseUrl(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/\/+$/, '').toLowerCase();
}

export function normalizeGlobalApiKeysByBaseUrl(
  input: GlobalApiKeysByBaseUrl | null | undefined
): GlobalApiKeysByBaseUrl {
  if (!input) {
    return {};
  }

  return Object.entries(input).reduce<GlobalApiKeysByBaseUrl>((acc, [baseUrl, apiKey]) => {
    const normalizedBaseUrl = normalizeGlobalApiKeyBaseUrl(baseUrl);
    if (!normalizedBaseUrl) {
      return acc;
    }

    acc[normalizedBaseUrl] = apiKey.trim();
    return acc;
  }, {});
}

export function resolveGlobalApiKeyForBaseUrl(
  input: GlobalApiKeysByBaseUrl | null | undefined,
  baseUrl: string | null | undefined
): string {
  const normalizedBaseUrl = normalizeGlobalApiKeyBaseUrl(baseUrl);
  if (!normalizedBaseUrl) {
    return '';
  }

  return normalizeGlobalApiKeysByBaseUrl(input)[normalizedBaseUrl] ?? '';
}

export function assignGlobalApiKeyForBaseUrl(
  input: GlobalApiKeysByBaseUrl | null | undefined,
  baseUrl: string | null | undefined,
  apiKey: string | null | undefined
): GlobalApiKeysByBaseUrl {
  const normalizedBaseUrl = normalizeGlobalApiKeyBaseUrl(baseUrl);
  const normalizedApiKey = (apiKey ?? '').trim();
  const next = { ...normalizeGlobalApiKeysByBaseUrl(input) };

  if (!normalizedBaseUrl) {
    return next;
  }

  next[normalizedBaseUrl] = normalizedApiKey;
  return next;
}
