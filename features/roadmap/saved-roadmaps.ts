import type { Edge, Node } from 'reactflow';
import type { CourseNodeData } from './types';

const PREFIX = 'roadmap-save-';

export interface SavedRoadmap {
  id: string;
  name: string;
  timestamp: number;
  nodes: Node<CourseNodeData>[];
  edges: Edge[];
}

function read(key: string): SavedRoadmap | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null') as SavedRoadmap | null;
    return value && Array.isArray(value.nodes) ? value : null;
  } catch {
    return null;
  }
}

export const loadRoadmap = (id: string): SavedRoadmap | null => (id.startsWith(PREFIX) ? read(id) : null);

export const listRoadmaps = (): SavedRoadmap[] =>
  Object.keys(localStorage)
    .filter((key) => key.startsWith(PREFIX))
    .map(read)
    .filter((value): value is SavedRoadmap => value !== null)
    .sort((a, b) => b.timestamp - a.timestamp);

export const newRoadmapId = () => `${PREFIX}${Date.now()}`;
export const saveRoadmap = (roadmap: SavedRoadmap) => localStorage.setItem(roadmap.id, JSON.stringify(roadmap));
export const removeRoadmap = (id: string) => localStorage.removeItem(id);
