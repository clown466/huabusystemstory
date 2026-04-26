import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface SeedanceState {
    sourceScript: string;
    visualDictionary: string;
    audiovisualUnits: string;
    isGeneratingDictionary: boolean;
    isGeneratingUnits: boolean;
    setSourceScript: (script: string) => void;
    setVisualDictionary: (dictionary: string) => void;
    setAudiovisualUnits: (units: string) => void;
    setIsGeneratingDictionary: (isGenerating: boolean) => void;
    setIsGeneratingUnits: (isGenerating: boolean) => void;
}

export const useSeedanceStore = create<SeedanceState>()(
    persist(
        (set) => ({
            sourceScript: '',
            visualDictionary: '',
            audiovisualUnits: '',
            isGeneratingDictionary: false,
            isGeneratingUnits: false,

            setSourceScript: (script) => set({ sourceScript: script }),
            setVisualDictionary: (dictionary) => set({ visualDictionary: dictionary }),
            setAudiovisualUnits: (units) => set({ audiovisualUnits: units }),
            setIsGeneratingDictionary: (isGenerating) => set({ isGeneratingDictionary: isGenerating }),
            setIsGeneratingUnits: (isGenerating) => set({ isGeneratingUnits: isGenerating }),
        }),
        {
            name: 'storyboard-seedance-storage',
            partialize: (state) => ({
                sourceScript: state.sourceScript,
                visualDictionary: state.visualDictionary,
                audiovisualUnits: state.audiovisualUnits,
            }),
        }
    )
);
