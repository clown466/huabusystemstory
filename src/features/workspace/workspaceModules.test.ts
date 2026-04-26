import { describe, expect, it } from 'vitest';

import {
  DEFAULT_WORKSPACE_MODULE_ID,
  WORKSPACE_MODULES,
  getWorkspaceModule,
} from './workspaceModules';

describe('workspaceModules', () => {
  it('exposes the two initial workspace modules', () => {
    expect(WORKSPACE_MODULES.map((module) => module.id)).toEqual(['director', 'writing']);
  });

  it('uses the director module as the default selection', () => {
    expect(DEFAULT_WORKSPACE_MODULE_ID).toBe('director');
  });

  it('falls back to the default module when an unknown id is requested', () => {
    expect(getWorkspaceModule('unknown').id).toBe('director');
  });
});
