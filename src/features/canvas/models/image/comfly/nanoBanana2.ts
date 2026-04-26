import type { ImageModelDefinition } from '../../types';

export const COMFLY_NANO_BANANA_2_MODEL_ID = 'comfly/nano-banana-2';

const COMFLY_NANO_BANANA_2_ASPECT_RATIOS = [
    '1:1',
    '1:4',
    '1:8',
    '9:16',
    '16:9',
    '3:4',
    '4:3',
    '4:1',
    '8:1',
    '2:3',
    '3:2',
    '5:4',
    '4:5',
    '21:9',
] as const;

export const imageModel: ImageModelDefinition = {
    id: COMFLY_NANO_BANANA_2_MODEL_ID,
    mediaType: 'image',
    displayName: 'Nano Banana 2 (Comfly)',
    providerId: 'comfly',
    description: 'Comfly · Nano Banana 2 图像生成与编辑',
    eta: '1min',
    expectedDurationMs: 60000,
    defaultAspectRatio: '1:1',
    defaultResolution: '1K',
    aspectRatios: COMFLY_NANO_BANANA_2_ASPECT_RATIOS.map((value) => ({ value, label: value })),
    resolutions: [
        { value: '1K', label: '1K' },
        { value: '2K', label: '2K' },
        { value: '4K', label: '4K' },
    ],
    resolveRequest: ({ referenceImageCount }) => ({
        requestModel: COMFLY_NANO_BANANA_2_MODEL_ID,
        modeLabel: referenceImageCount > 0 ? '编辑模式' : '生成模式',
    }),
};
