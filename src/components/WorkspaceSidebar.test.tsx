import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { WorkspaceSidebar } from './WorkspaceSidebar';

describe('WorkspaceSidebar', () => {
  it('renders module titles when expanded', () => {
    const markup = renderToStaticMarkup(
      <WorkspaceSidebar
        activeModuleId="director"
        collapsed={false}
        onSelectModule={() => {}}
        onToggleCollapsed={() => {}}
      />
    );

    expect(markup).toContain('AI漫剧导演系统');
    expect(markup).toContain('写作系统');
    expect(markup).toContain('功能面板占位区');
  });

  it('hides the large panel content when collapsed', () => {
    const markup = renderToStaticMarkup(
      <WorkspaceSidebar
        activeModuleId="director"
        collapsed
        onSelectModule={() => {}}
        onToggleCollapsed={() => {}}
      />
    );

    expect(markup).not.toContain('功能面板占位区');
    expect(markup).toContain('展开侧边栏');
  });
});
