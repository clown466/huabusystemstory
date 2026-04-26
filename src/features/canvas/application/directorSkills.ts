import storyboardCore from './skills/导演分镜工具/director-storyboard-core.md?raw';
import storyboardAdvanced from './skills/导演分镜工具/director-storyboard-advanced.md?raw';

import visualCore from './skills/镜头画面设计/director-visual-design-core.md?raw';
import visualAdvanced from './skills/镜头画面设计/director-visual-design-advanced.md?raw';

import actionSeq from './skills/镜头序列设计/Action_Sequence_Designer.SKILL.md?raw';
import dailySeq from './skills/镜头序列设计/Daily_Atmosphere_Designer.skill.md?raw';
import dialogueSeq from './skills/镜头序列设计/Dialogue_Shot_Sequence_Designer.SKILL.md?raw';
import emotionalSeq from './skills/镜头序列设计/Emotional_Sequence_Designer.SKILL.md?raw';
import fantasySeq from './skills/镜头序列设计/Fantasy_Spectacle_Designer.skill.md?raw';
import innerSeq from './skills/镜头序列设计/Inner_Monologue_Sequence_Designer.skill.md?raw';
import montageSeq from './skills/镜头序列设计/Montage_Transition_Designer.SKILL.md?raw';
import suspenseSeq from './skills/镜头序列设计/Suspense_Thriller_Designer.SKILL.md?raw';

import rhythmSkill from './skills/竖屏短剧镜头节奏优化大师/vertical-short-video-rhythm/SKILL.md?raw';
import rhythmTemplate from './skills/竖屏短剧镜头节奏优化大师/vertical-short-video-rhythm/prompt-template.md?raw';
import rhythmChecklist from './skills/竖屏短剧镜头节奏优化大师/vertical-short-video-rhythm/checklist.md?raw';

export type DirectorSkillType = 'storyboard' | 'visual' | 'sequence' | 'rhythm';

export interface DirectorSkillDefinition {
  id: string;
  name: string;
  description: string;
  type: DirectorSkillType;
  getSystemPrompt: () => string;
}

export const DIRECTOR_SKILLS: DirectorSkillDefinition[] = [
  {
    id: 'skill-storyboard-core',
    name: '基础分镜导演',
    description: '核心版规则，将小说/剧本转化为标准分镜表',
    type: 'storyboard',
    getSystemPrompt: () => storyboardCore,
  },
  {
    id: 'skill-storyboard-advanced',
    name: '进阶分镜导演',
    description: '融合进阶规则，产出更具深度的分镜',
    type: 'storyboard',
    getSystemPrompt: () => `${storyboardCore}\n\n---\n\n${storyboardAdvanced}`,
  },
  {
    id: 'skill-visual-core',
    name: '基础画面设计',
    description: '生成AI绘图/视频可执行的Prompt指令',
    type: 'visual',
    getSystemPrompt: () => visualCore,
  },
  {
    id: 'skill-visual-advanced',
    name: '进阶画面设计',
    description: '融合高级光影与运镜词典的精细设计',
    type: 'visual',
    getSystemPrompt: () => `${visualCore}\n\n---\n\n${visualAdvanced}`,
  },
  {
    id: 'skill-seq-action',
    name: '动作戏序列设计',
    description: '设计连贯、有冲击力的动作场景',
    type: 'sequence',
    getSystemPrompt: () => actionSeq,
  },
  {
    id: 'skill-seq-dialogue',
    name: '对话戏序列设计',
    description: '处理长对话场景，避免沉闷的站桩输出',
    type: 'sequence',
    getSystemPrompt: () => dialogueSeq,
  },
  {
    id: 'skill-seq-suspense',
    name: '悬疑惊悚序列设计',
    description: '营造紧张压抑的悬疑氛围',
    type: 'sequence',
    getSystemPrompt: () => suspenseSeq,
  },
  {
    id: 'skill-seq-emotional',
    name: '情绪爆发序列设计',
    description: '强化情绪渲染，直击观众内心',
    type: 'sequence',
    getSystemPrompt: () => emotionalSeq,
  },
  {
    id: 'skill-seq-fantasy',
    name: '奇幻大场面序列设计',
    description: '用于构建宏大的奇观或特效镜头',
    type: 'sequence',
    getSystemPrompt: () => fantasySeq,
  },
  {
    id: 'skill-seq-daily',
    name: '日常氛围序列设计',
    description: '建立世界观和人物生活质感',
    type: 'sequence',
    getSystemPrompt: () => dailySeq,
  },
  {
    id: 'skill-seq-montage',
    name: '蒙太奇序列设计',
    description: '用于时间推移或铺垫的压缩呈现',
    type: 'sequence',
    getSystemPrompt: () => montageSeq,
  },
  {
    id: 'skill-seq-inner',
    name: '内心独白序列设计',
    description: '具象化角色的深层潜意识心理活动',
    type: 'sequence',
    getSystemPrompt: () => innerSeq,
  },
  {
    id: 'skill-rhythm-core',
    name: '竖屏节奏优化',
    description: '优化前3秒钩子、完播率及留存节奏',
    type: 'rhythm',
    getSystemPrompt: () => `${rhythmSkill}\n\n【内置模板参考】：\n${rhythmTemplate}\n\n【内置检查清单】：\n${rhythmChecklist}`,
  }
];

export function getDirectorSkill(id: string): DirectorSkillDefinition {
  return DIRECTOR_SKILLS.find((skill) => skill.id === id) || DIRECTOR_SKILLS[0];
}

export function getSkillsByType(type: DirectorSkillType): DirectorSkillDefinition[] {
  return DIRECTOR_SKILLS.filter((skill) => skill.type === type);
}
