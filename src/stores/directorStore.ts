import { create } from 'zustand';
import type { DirectorSkillType } from '@/features/canvas/application/directorSkills';
import { DEFAULT_CHAT_MODEL_ID } from '@/features/canvas/models';

interface DirectorState {
  activeCategory: DirectorSkillType | null;
  setActiveCategory: (category: DirectorSkillType | null) => void;
  novelText: string;
  setNovelText: (text: string) => void;
  activeSkillId: string;
  setActiveSkillId: (skillId: string) => void;
  selectedModelId: string;
  setSelectedModelId: (modelId: string) => void;
  resultTexts: Record<string, string>;
  setResultText: (skillId: string, text: string) => void;
}

export const useDirectorStore = create<DirectorState>((set) => ({
  activeCategory: null,
  setActiveCategory: (activeCategory) => set({ activeCategory }),
  
  novelText: '',
  setNovelText: (novelText) => set({ novelText }),
  
  activeSkillId: '',
  setActiveSkillId: (activeSkillId) => set({ activeSkillId }),
  
  selectedModelId: DEFAULT_CHAT_MODEL_ID,
  setSelectedModelId: (selectedModelId) => set({ selectedModelId }),
  
  resultTexts: {},
  setResultText: (skillId, text) =>
    set((state) => ({
      resultTexts: {
        ...state.resultTexts,
        [skillId]: text,
      },
    })),
}));
