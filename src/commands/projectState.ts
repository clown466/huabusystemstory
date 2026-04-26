import { invoke, isTauri } from '@tauri-apps/api/core';

export interface ProjectSummaryRecord {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  nodeCount: number;
}

export interface ProjectRecord {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  nodeCount: number;
  nodesJson: string;
  edgesJson: string;
  viewportJson: string;
  historyJson: string;
}

const WEB_PROJECT_RECORDS_STORAGE_KEY = 'fenjingdashi:web-project-records';

function readWebProjectRecords(): ProjectRecord[] {
  try {
    const raw = localStorage.getItem(WEB_PROJECT_RECORDS_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item): item is ProjectRecord => {
      if (!item || typeof item !== 'object') {
        return false;
      }

      const record = item as Partial<ProjectRecord>;
      return typeof record.id === 'string' && typeof record.name === 'string';
    });
  } catch {
    return [];
  }
}

function writeWebProjectRecords(records: ProjectRecord[]): void {
  localStorage.setItem(WEB_PROJECT_RECORDS_STORAGE_KEY, JSON.stringify(records));
}

function listWebProjectRecords(): ProjectRecord[] {
  return readWebProjectRecords().sort((left, right) => right.updatedAt - left.updatedAt);
}

function upsertWebProjectRecord(record: ProjectRecord): void {
  const records = readWebProjectRecords();
  const existingIndex = records.findIndex((item) => item.id === record.id);
  if (existingIndex >= 0) {
    records[existingIndex] = record;
  } else {
    records.push(record);
  }
  writeWebProjectRecords(records);
}

function deleteWebProjectRecord(projectId: string): void {
  const nextRecords = readWebProjectRecords().filter((record) => record.id !== projectId);
  writeWebProjectRecords(nextRecords);
}

export async function listProjectSummaries(): Promise<ProjectSummaryRecord[]> {
  if (!isTauri()) {
    return listWebProjectRecords().map((record) => ({
      id: record.id,
      name: record.name,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      nodeCount: record.nodeCount,
    }));
  }

  return await invoke<ProjectSummaryRecord[]>('list_project_summaries');
}

export async function getProjectRecord(projectId: string): Promise<ProjectRecord | null> {
  if (!isTauri()) {
    return listWebProjectRecords().find((record) => record.id === projectId) ?? null;
  }

  return await invoke<ProjectRecord | null>('get_project_record', { projectId });
}

export async function upsertProjectRecord(record: ProjectRecord): Promise<void> {
  if (!isTauri()) {
    upsertWebProjectRecord(record);
    return;
  }

  await invoke('upsert_project_record', { record });
}

export async function updateProjectViewportRecord(
  projectId: string,
  viewportJson: string
): Promise<void> {
  if (!isTauri()) {
    const record = await getProjectRecord(projectId);
    if (!record) {
      return;
    }
    upsertWebProjectRecord({
      ...record,
      viewportJson,
      updatedAt: Date.now(),
    });
    return;
  }

  await invoke('update_project_viewport_record', { projectId, viewportJson });
}

export async function renameProjectRecord(
  projectId: string,
  name: string,
  updatedAt: number
): Promise<void> {
  if (!isTauri()) {
    const record = await getProjectRecord(projectId);
    if (!record) {
      return;
    }
    upsertWebProjectRecord({
      ...record,
      name,
      updatedAt,
    });
    return;
  }

  await invoke('rename_project_record', { projectId, name, updatedAt });
}

export async function deleteProjectRecord(projectId: string): Promise<void> {
  if (!isTauri()) {
    deleteWebProjectRecord(projectId);
    return;
  }

  await invoke('delete_project_record', { projectId });
}
