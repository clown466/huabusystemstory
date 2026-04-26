export function composeImagePrompt(upstreamTexts: string[], promptDraft: string): string {
  return [...upstreamTexts, promptDraft]
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0)
    .join('\n\n');
}
