import type { Edge, Node, XYPosition } from '@xyflow/react';

export const CANVAS_NODE_TYPES = {
  upload: 'uploadNode',
  imageEdit: 'imageNode',
  exportImage: 'exportImageNode',
  article: 'articleNode',
  storyboardPlan: 'storyboardPlanNode',
  textAnnotation: 'textAnnotationNode',
  group: 'groupNode',
  storyboardSplit: 'storyboardNode',
  storyboardGen: 'storyboardGenNode',
  metaPrompt: 'metaPromptNode',
  directorOrchestrator: 'directorOrchestratorNode',
  sequenceOrchestrator: 'sequenceOrchestratorNode',
  tableEditor: 'tableEditorNode',
} as const;

export type CanvasNodeType = (typeof CANVAS_NODE_TYPES)[keyof typeof CANVAS_NODE_TYPES];

export const DEFAULT_ASPECT_RATIO = '1:1';
export const AUTO_REQUEST_ASPECT_RATIO = 'auto';
export const DEFAULT_NODE_WIDTH = 220;
export const EXPORT_RESULT_NODE_DEFAULT_WIDTH = 384;
export const EXPORT_RESULT_NODE_LAYOUT_HEIGHT = 288;
export const EXPORT_RESULT_NODE_MIN_WIDTH = 168;
export const EXPORT_RESULT_NODE_MIN_HEIGHT = 168;

export const IMAGE_SIZES = ['0.5K', '1K', '2K', '4K'] as const;
export const IMAGE_ASPECT_RATIOS = [
  '1:1',
  '16:9',
  '9:16',
  '4:3',
  '3:4',
  '21:9',
] as const;

export type ImageSize = (typeof IMAGE_SIZES)[number];

export interface NodeDisplayData {
  displayName?: string;
  [key: string]: unknown;
}

export interface NodeImageData extends NodeDisplayData {
  imageUrl: string | null;
  previewImageUrl?: string | null;
  aspectRatio: string;
  isSizeManuallyAdjusted?: boolean;
  [key: string]: unknown;
}

export interface UploadImageNodeData extends NodeImageData {
  sourceFileName?: string | null;
}

export type ExportImageNodeResultKind =
  | 'generic'
  | 'storyboardGenOutput'
  | 'storyboardSplitExport'
  | 'storyboardFrameEdit';

export interface ExportImageNodeData extends NodeImageData {
  resultKind?: ExportImageNodeResultKind;
}

export interface GroupNodeData extends NodeDisplayData {
  label: string;
  [key: string]: unknown;
}

export interface TextAnnotationNodeData extends NodeDisplayData {
  content: string;
  [key: string]: unknown;
}

export interface ArticleNodeData extends NodeDisplayData {
  content: string;
  [key: string]: unknown;
}

export interface StoryboardPlanNodeData extends NodeDisplayData {
  model: string;
  prompt: string;
  result: string;
  layoutPreset?: 'auto' | '3x3' | '4x4' | '5x5' | 'custom';
  customFrameCount?: number;
  isGenerating?: boolean;
  generationStartedAt?: number | null;
  generationDurationMs?: number;
  [key: string]: unknown;
}

export interface ImageEditNodeData extends NodeImageData {
  prompt: string;
  model: string;
  size: ImageSize;
  requestAspectRatio?: string;
  extraParams?: Record<string, unknown>;
  isGenerating?: boolean;
  generationStartedAt?: number | null;
  generationDurationMs?: number;
}

export type MetaPromptMode = 'generate' | 'optimize' | 'evaluate' | 'extract' | 'explain';

export const META_PROMPT_MODES: MetaPromptMode[] = ['generate', 'optimize', 'evaluate', 'extract', 'explain'];

/** 姣忕妯″紡鍚勮嚜鐙珛鐨勭粨鏋滃瓨鍌?*/
export type MetaPromptResults = Record<MetaPromptMode, string>;

export interface MetaPromptNodeData extends NodeDisplayData {
  /** 鍏冩彁绀鸿瘝妯″紡锛氱敓鎴?/ 浼樺寲 / 璇勪及 */
  mode: MetaPromptMode;
  /** 鐢ㄦ埛闇€姹傛弿杩帮紙鐢熸垚妯″紡锛夋垨寰呬紭鍖?璇勪及鐨勬彁绀鸿瘝锛堜紭鍖?璇勪及妯″紡锛?*/
  prompt: string;
  /** 闂鎻忚堪锛堜紭鍖栨ā寮忓彲閫夛級 */
  problemDescription: string;
  /** 鍚勬ā寮忕嫭绔嬬殑 AI 鐢熸垚缁撴灉 */
  results: MetaPromptResults;
  /** Chat 妯″瀷 ID */
  model: string;
  /** 鏄惁姝ｅ湪鐢熸垚 */
  isGenerating?: boolean;
  generationStartedAt?: number | null;
  generationDurationMs?: number;
  [key: string]: unknown;
}

export interface StoryboardFrameItem {
  id: string;
  imageUrl: string | null;
  previewImageUrl?: string | null;
  aspectRatio?: string;
  note: string;
  order: number;
}

export interface StoryboardExportOptions {
  showFrameIndex: boolean;
  showFrameNote: boolean;
  notePlacement: 'overlay' | 'bottom';
  imageFit: 'cover' | 'contain';
  frameIndexPrefix: string;
  cellGap: number;
  outerPadding: number;
  fontSize: number;
  backgroundColor: string;
  textColor: string;
}

export interface StoryboardSplitNodeData {
  displayName?: string;
  aspectRatio: string;
  frameAspectRatio?: string;
  gridRows: number;
  gridCols: number;
  frames: StoryboardFrameItem[];
  exportOptions?: StoryboardExportOptions;
  [key: string]: unknown;
}

export interface StoryboardGenFrameItem {
  id: string;
  description: string;
  referenceIndex: number | null;
}

export interface StoryboardGenNodeData {
  displayName?: string;
  gridRows: number;
  gridCols: number;
  frames: StoryboardGenFrameItem[];
  model: string;
  size: ImageSize;
  requestAspectRatio: string;
  extraParams?: Record<string, unknown>;
  imageUrl: string | null;
  previewImageUrl?: string | null;
  aspectRatio: string;
  isGenerating?: boolean;
  generationStartedAt?: number | null;
  generationDurationMs?: number;
  [key: string]: unknown;
}

export interface DirectorOrchestratorNodeData extends NodeDisplayData {
  model: string;
  activeSkillId: string;
  result: string;
  isGenerating?: boolean;
  generationStartedAt?: number | null;
  generationDurationMs?: number;
  [key: string]: unknown;
}

export interface SequenceOrchestratorNodeData extends NodeDisplayData {
  model: string;
  result: string;
  isGenerating?: boolean;
  generationStartedAt?: number | null;
  generationDurationMs?: number;
  generationStatusText?: string;
  [key: string]: unknown;
}

export type CanvasNodeData =
  | UploadImageNodeData
  | ExportImageNodeData
  | ArticleNodeData
  | StoryboardPlanNodeData
  | TextAnnotationNodeData
  | GroupNodeData
  | ImageEditNodeData
  | StoryboardSplitNodeData
  | StoryboardGenNodeData
  | MetaPromptNodeData
  | DirectorOrchestratorNodeData
  | SequenceOrchestratorNodeData
  | TableEditorNodeData;

export type CanvasNode = Node<CanvasNodeData, CanvasNodeType>;
export type CanvasEdge = Edge;

export interface NodeCreationDto {
  type: CanvasNodeType;
  position: XYPosition;
  data?: Partial<CanvasNodeData>;
}

export interface StoryboardNodeCreationDto {
  position: XYPosition;
  rows: number;
  cols: number;
  frames: StoryboardFrameItem[];
}

export const NODE_TOOL_TYPES = {
  crop: 'crop',
  annotate: 'annotate',
  splitStoryboard: 'split-storyboard',
} as const;

export type NodeToolType = (typeof NODE_TOOL_TYPES)[keyof typeof NODE_TOOL_TYPES];

export interface ActiveToolDialog {
  nodeId: string;
  toolType: NodeToolType;
}

export function isUploadNode(
  node: CanvasNode | null | undefined
): node is Node<UploadImageNodeData, typeof CANVAS_NODE_TYPES.upload> {
  return node?.type === CANVAS_NODE_TYPES.upload;
}

export function isImageEditNode(
  node: CanvasNode | null | undefined
): node is Node<ImageEditNodeData, typeof CANVAS_NODE_TYPES.imageEdit> {
  return node?.type === CANVAS_NODE_TYPES.imageEdit;
}

export function isExportImageNode(
  node: CanvasNode | null | undefined
): node is Node<ExportImageNodeData, typeof CANVAS_NODE_TYPES.exportImage> {
  return node?.type === CANVAS_NODE_TYPES.exportImage;
}

export function isGroupNode(
  node: CanvasNode | null | undefined
): node is Node<GroupNodeData, typeof CANVAS_NODE_TYPES.group> {
  return node?.type === CANVAS_NODE_TYPES.group;
}

export function isTextAnnotationNode(
  node: CanvasNode | null | undefined
): node is Node<TextAnnotationNodeData, typeof CANVAS_NODE_TYPES.textAnnotation> {
  return node?.type === CANVAS_NODE_TYPES.textAnnotation;
}

export function isArticleNode(
  node: CanvasNode | null | undefined
): node is Node<ArticleNodeData, typeof CANVAS_NODE_TYPES.article> {
  return node?.type === CANVAS_NODE_TYPES.article;
}

export function isStoryboardPlanNode(
  node: CanvasNode | null | undefined
): node is Node<StoryboardPlanNodeData, typeof CANVAS_NODE_TYPES.storyboardPlan> {
  return node?.type === CANVAS_NODE_TYPES.storyboardPlan;
}

export function isStoryboardSplitNode(
  node: CanvasNode | null | undefined
): node is Node<StoryboardSplitNodeData, typeof CANVAS_NODE_TYPES.storyboardSplit> {
  return node?.type === CANVAS_NODE_TYPES.storyboardSplit;
}

export function isStoryboardGenNode(
  node: CanvasNode | null | undefined
): node is Node<StoryboardGenNodeData, typeof CANVAS_NODE_TYPES.storyboardGen> {
  return node?.type === CANVAS_NODE_TYPES.storyboardGen;
}

export function isMetaPromptNode(
  node: CanvasNode | null | undefined
): node is Node<MetaPromptNodeData, typeof CANVAS_NODE_TYPES.metaPrompt> {
  return node?.type === CANVAS_NODE_TYPES.metaPrompt;
}


export interface TableEditorNodeData extends NodeDisplayData {
  text: string;
  activeMode: 'table' | 'markdown';
}

export function isTableEditorNode(
  node: CanvasNode | null | undefined
): node is Node<TableEditorNodeData, typeof CANVAS_NODE_TYPES.tableEditor> {
  return node?.type === CANVAS_NODE_TYPES.tableEditor;
}

export function isDirectorOrchestratorNode(
  node: CanvasNode | null | undefined
): node is Node<DirectorOrchestratorNodeData, typeof CANVAS_NODE_TYPES.directorOrchestrator> {
  return node?.type === CANVAS_NODE_TYPES.directorOrchestrator;
}

export function isSequenceOrchestratorNode(
  node: CanvasNode | null | undefined
): node is Node<SequenceOrchestratorNodeData, typeof CANVAS_NODE_TYPES.sequenceOrchestrator> {
  return node?.type === CANVAS_NODE_TYPES.sequenceOrchestrator;
}

export function nodeHasImage(node: CanvasNode | null | undefined): boolean {
  if (!node) {
    return false;
  }

  if (isUploadNode(node) || isImageEditNode(node) || isExportImageNode(node)) {
    return Boolean(node.data.imageUrl);
  }

  if (isStoryboardSplitNode(node)) {
    return node.data.frames.some((frame) => Boolean(frame.imageUrl));
  }

  if (isStoryboardGenNode(node)) {
    return Boolean(node.data.imageUrl);
  }

  return false;
}

