import type { NodeTypes } from '@xyflow/react';

import { ArticleNode } from './ArticleNode';
import { DirectorOrchestratorNode } from './DirectorOrchestratorNode';
import { SequenceOrchestratorNode } from './SequenceOrchestratorNode';
import { GroupNode } from './GroupNode';
import { ImageEditNode } from './ImageEditNode';
import { ImageNode } from './ImageNode';
import { MetaPromptNode } from './MetaPromptNode';
import { StoryboardGenNode } from './StoryboardGenNode';
import { StoryboardPlanNode } from './StoryboardPlanNode';
import { StoryboardNode } from './StoryboardNode';
import { TextAnnotationNode } from './TextAnnotationNode';
import { TableEditorNode } from './TableEditorNode';
import { UploadNode } from './UploadNode';

export const nodeTypes: NodeTypes = {
  articleNode: ArticleNode,
  directorOrchestratorNode: DirectorOrchestratorNode,
  sequenceOrchestratorNode: SequenceOrchestratorNode,
  exportImageNode: ImageNode,
  groupNode: GroupNode,
  imageNode: ImageEditNode,
  metaPromptNode: MetaPromptNode,
  storyboardGenNode: StoryboardGenNode,
  storyboardPlanNode: StoryboardPlanNode,
  storyboardNode: StoryboardNode,
  textAnnotationNode: TextAnnotationNode,
  tableEditorNode: TableEditorNode,
  uploadNode: UploadNode,
};

export {
  ArticleNode,
  DirectorOrchestratorNode,
  SequenceOrchestratorNode,
  GroupNode,
  ImageEditNode,
  ImageNode,
  MetaPromptNode,
  StoryboardGenNode,
  StoryboardPlanNode,
  StoryboardNode,
  TextAnnotationNode,
  TableEditorNode,
  UploadNode,
};

