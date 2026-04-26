import { BookOpenText, ChevronLeft, ChevronRight, Clapperboard } from 'lucide-react';
import { DirectorSidebarPanel } from '@/features/workspace/DirectorSidebarPanel';

import {
  getWorkspaceModule,
  WORKSPACE_MODULES,
  type WorkspaceModuleDefinition,
} from '@/features/workspace/workspaceModules';

interface WorkspaceSidebarProps {
  activeModuleId: string;
  collapsed: boolean;
  onSelectModule: (moduleId: WorkspaceModuleDefinition['id']) => void;
  onToggleCollapsed: () => void;
}

function resolveModuleIcon(moduleId: WorkspaceModuleDefinition['id']) {
  return moduleId === 'director' ? Clapperboard : BookOpenText;
}

export function WorkspaceSidebar({
  activeModuleId,
  collapsed,
  onSelectModule,
  onToggleCollapsed,
}: WorkspaceSidebarProps) {
  const activeModule = getWorkspaceModule(activeModuleId);

  return (
    <aside
      className={`flex h-full shrink-0 flex-col border-r border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.04)] bg-bg transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        collapsed ? 'w-[72px]' : 'w-[360px]'
      }`}
    >
      <div className={`border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.04)] ${collapsed ? 'px-3 py-6' : 'px-8 py-8'}`}>
        <div className="flex items-center justify-between gap-4">
          <div className={collapsed ? 'opacity-0 scale-95 origin-left hidden' : 'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]'}>
            <div className="text-[9px] uppercase tracking-[0.45em] text-text-muted font-bold mb-1">Architecture</div>
            <div className="text-xl font-light tracking-tight text-text">Workspace Layer</div>
          </div>
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Expand' : 'Collapse'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[rgba(0,0,0,0.1)] dark:border-[rgba(255,255,255,0.1)] bg-surface text-text backdrop-blur-md transition-all duration-500 hover:scale-95 hover:bg-text hover:text-bg shadow-sm"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className={`flex flex-col border-b border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.04)] ${collapsed ? 'gap-4 px-3 py-6' : 'gap-3 px-6 py-6'}`}>
        {WORKSPACE_MODULES.map((module) => {
          const active = module.id === activeModule.id;
          const Icon = resolveModuleIcon(module.id);

          return (
            <button
              key={module.id}
              type="button"
              onClick={() => onSelectModule(module.id)}
              className={`group flex min-w-0 items-center rounded-sm text-left transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden relative ${
                active
                  ? 'bg-text text-bg shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgba(255,255,255,0.15)] scale-100 z-10'
                  : 'bg-transparent text-text-muted hover:bg-surface hover:text-text hover:scale-[0.98]'
              } ${collapsed ? 'justify-center w-10 h-10 mx-auto' : 'flex-1 gap-4 px-5 py-4'}`}
              title={module.title}
            >
              <Icon className={`h-4 w-4 shrink-0 transition-transform duration-500 group-hover:scale-110 ${active ? 'text-bg' : 'text-text-muted group-hover:text-text'}`} />
              {!collapsed && <span className="truncate text-[13px] tracking-wide font-medium relative top-[1px]">{module.title}</span>}
            </button>
          );
        })}
      </div>

      {!collapsed && (
        <div className="ui-scrollbar flex-1 px-6 py-6 overflow-y-auto">
        <div className="flex relative overflow-visible h-auto min-h-full flex-col rounded-md border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.05)] bg-surface p-6 shadow-sm group">
          <div className="absolute inset-0 bg-text opacity-0 group-hover:opacity-[0.02] dark:group-hover:opacity-[0.04] transition-opacity duration-700 ease-out pointer-events-none" />
          <div className="rounded-sm border border-text/10 bg-transparent px-3 py-2 text-[10px] uppercase tracking-widest text-text">
            System Instance
          </div>

          <div className="mt-4">
            <div className="text-xl font-semibold text-text-dark">{activeModule.title}</div>
            <div className="mt-1 text-sm text-text-muted">{activeModule.subtitle}</div>
          </div>

          <div className="mt-5 rounded-2xl border border-[rgba(255,255,255,0.08)] bg-black/20 p-4">
            <div className="text-sm leading-6 text-text-muted">{activeModule.description}</div>
          </div>

          <div className="mt-4 flex-1">
            {activeModule.id === 'director' ? (
              <DirectorSidebarPanel />
            ) : (
              <div className="rounded-[24px] border border-dashed border-[rgba(255,255,255,0.12)] bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.14),transparent_48%),rgba(255,255,255,0.02)] p-5">
                <div className="text-sm font-medium text-text-dark">功能面板占位区</div>
                <div className="mt-3 text-sm leading-6 text-text-muted">
                  {activeModule.primaryHint}
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      )}
    </aside>
  );
}
