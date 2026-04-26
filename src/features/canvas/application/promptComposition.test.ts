import { describe, expect, it } from 'vitest';

import { composeImagePrompt } from './promptComposition';

describe('composeImagePrompt', () => {
  it('combines upstream article text with the local prompt', () => {
    expect(composeImagePrompt(['第一段', '第二段'], '镜头特写')).toBe('第一段\n\n第二段\n\n镜头特写');
  });

  it('trims empty segments out of the final prompt', () => {
    expect(composeImagePrompt(['', '  场景设定  '], '  ')).toBe('场景设定');
  });
});
