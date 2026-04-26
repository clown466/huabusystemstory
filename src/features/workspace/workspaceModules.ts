export interface WorkspaceModuleDefinition {
  id: 'director' | 'seedanceDirector' | 'writing';
  title: string;
  subtitle: string;
  description: string;
  primaryHint: string;
}

export const WORKSPACE_MODULES: WorkspaceModuleDefinition[] = [
  {
    id: 'director',
    title: 'AI漫剧导演系统',
    subtitle: '分镜策划、导演拆解与画布联动入口',
    description: '这里先作为导演系统壳面板，后续可以挂分镜规划、角色调度、镜头分析等工具。',
    primaryHint: '后续可放置分镜规划、角色调度、镜头拆解等功能',
  },
  {
    id: 'seedanceDirector',
    title: 'Seedance 导演系统',
    subtitle: '视觉词典与视听单元自动化拆解',
    description: 'Seedance 专用二阶段视频提示词自动生成系统。在此进行剧本剥离与提示词映射。',
    primaryHint: '粘贴剧本 -> 提取视觉要素 -> 生成视听单元',
  },
  {
    id: 'writing',
    title: '写作系统',
    subtitle: '小说、剧本与长文创作入口',
    description: '这里先作为写作系统壳面板，后续可以挂章节写作、润色、续写、提纲生成等能力。',
    primaryHint: '后续可放置章节写作、提纲整理、润色续写等功能',
  },
];

export const DEFAULT_WORKSPACE_MODULE_ID = WORKSPACE_MODULES[0].id;

export function getWorkspaceModule(moduleId: string): WorkspaceModuleDefinition {
  return (
    WORKSPACE_MODULES.find((module) => module.id === moduleId)
    ?? WORKSPACE_MODULES[0]
  );
}
