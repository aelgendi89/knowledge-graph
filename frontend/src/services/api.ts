import axios from 'axios';
import { WordNode, Relationship, GraphData, RelationshipType, TypeItem, Ontology, OntologyStats } from '../types/graph';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Ontologies API
export const getOntologies = async (): Promise<Ontology[]> => {
  const response = await api.get<Ontology[]>('/ontologies');
  return response.data;
};

export const getOntology = async (id: string): Promise<Ontology> => {
  const response = await api.get<Ontology>(`/ontologies/${encodeURIComponent(id)}`);
  return response.data;
};

export const createOntology = async (name: string, description: string, color: string): Promise<Ontology> => {
  const response = await api.post<Ontology>('/ontologies', { name, description, color });
  return response.data;
};

export const updateOntology = async (id: string, name: string, description: string, color: string): Promise<Ontology> => {
  const response = await api.put<Ontology>(`/ontologies/${encodeURIComponent(id)}`, { name, description, color });
  return response.data;
};

export const deleteOntology = async (id: string): Promise<void> => {
  await api.delete(`/ontologies/${encodeURIComponent(id)}`);
};

export const getOntologyStats = async (id: string): Promise<OntologyStats> => {
  const response = await api.get<OntologyStats>(`/ontologies/${encodeURIComponent(id)}/stats`);
  return response.data;
};

// Nodes API
export const getNodes = async (ontologyId?: string): Promise<WordNode[]> => {
  const params = ontologyId ? { ontologyId } : {};
  const response = await api.get<WordNode[]>('/nodes', { params });
  return response.data;
};

export const createNode = async (name: string, type: string, ontologyId?: string): Promise<WordNode> => {
  const response = await api.post<WordNode>('/nodes', { name, type, ontologyId });
  return response.data;
};

export const deleteNode = async (id: string): Promise<void> => {
  await api.delete(`/nodes/${encodeURIComponent(id)}`);
};

// Relationships API
export const getRelationships = async (ontologyId?: string): Promise<Relationship[]> => {
  const params = ontologyId ? { ontologyId } : {};
  const response = await api.get<Relationship[]>('/relationships', { params });
  return response.data;
};

export const createRelationship = async (
  fromId: string,
  toId: string,
  type: string,
  explanation: string
): Promise<Relationship> => {
  const response = await api.post<Relationship>('/relationships', {
    fromId,
    toId,
    type,
    explanation,
  });
  return response.data;
};

export const deleteRelationship = async (id: string): Promise<void> => {
  await api.delete(`/relationships/${encodeURIComponent(id)}`);
};

export const getRelationshipTypes = async (): Promise<RelationshipType[]> => {
  const response = await api.get<RelationshipType[]>('/relationships/types');
  return response.data;
};

// Types API
export const getWordTypes = async (): Promise<TypeItem[]> => {
  const response = await api.get<TypeItem[]>('/types/word-types');
  return response.data;
};

export const createWordType = async (name: string): Promise<TypeItem> => {
  const response = await api.post<TypeItem>('/types/word-types', { name });
  return response.data;
};

export const deleteWordType = async (id: string): Promise<void> => {
  await api.delete(`/types/word-types/${encodeURIComponent(id)}`);
};

export const getRelationshipTypesFromDB = async (): Promise<TypeItem[]> => {
  const response = await api.get<TypeItem[]>('/types/relationship-types');
  return response.data;
};

export const createRelationshipType = async (name: string): Promise<TypeItem> => {
  const response = await api.post<TypeItem>('/types/relationship-types', { name });
  return response.data;
};

export const deleteRelationshipType = async (id: string): Promise<void> => {
  await api.delete(`/types/relationship-types/${encodeURIComponent(id)}`);
};

// Graph API
export const getGraphData = async (ontologyId?: string): Promise<GraphData> => {
  const params = ontologyId ? { ontologyId } : {};
  const response = await api.get<GraphData>('/graph', { params });
  return response.data;
};

export const searchGraph = async (query: string, ontologyId?: string): Promise<GraphData> => {
  const params: Record<string, string> = { q: query };
  if (ontologyId) params.ontologyId = ontologyId;
  
  const response = await api.get<GraphData>('/search', { params });
  return response.data;
};

// Upload API
export interface UploadResult {
  totalRows: number;
  nodesCreated: number;
  relationshipsCreated: number;
  relationshipTypesCreated: number;
  errors: string[];
}

export interface UploadResponse {
  success: boolean;
  message: string;
  result: UploadResult;
}

export const uploadExcel = async (file: File, ontologyId?: string): Promise<UploadResponse> => {
  const formData = new FormData();
  formData.append('file', file);
  if (ontologyId) {
    formData.append('ontologyId', ontologyId);
  }
  
  const response = await axios.post<UploadResponse>(`${API_BASE}/upload/excel`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

// Analytics API
export interface MostConnectedNode {
  name: string;
  type: string;
  relationshipCount: number;
}

export interface OrphanNode {
  name: string;
  type: string;
}

export interface DistributionItem {
  type: string;
  count: number;
}

export interface ConnectionInfo {
  name: string;
  type: string;
  relationType: string;
  direction: 'incoming' | 'outgoing';
}

export interface AnalyticsSummary {
  totalNodes: number;
  totalRelationships: number;
  averageRelationshipsPerNode: string;
  maxRelationshipsOnNode: number;
}

export interface PathResult {
  found: boolean;
  nodes?: string[];
  relationships?: string[];
  pathLength?: number;
  message?: string;
}

export const getMostConnectedNodes = async (ontologyId?: string, limit: number = 10): Promise<MostConnectedNode[]> => {
  const params: Record<string, string | number> = { limit };
  if (ontologyId) params.ontologyId = ontologyId;
  
  const response = await api.get<MostConnectedNode[]>('/analytics/most-connected', { params });
  return response.data;
};

export const getOrphanNodes = async (ontologyId?: string): Promise<OrphanNode[]> => {
  const params = ontologyId ? { ontologyId } : {};
  const response = await api.get<OrphanNode[]>('/analytics/orphan-nodes', { params });
  return response.data;
};

export const getRelationshipDistribution = async (ontologyId?: string): Promise<DistributionItem[]> => {
  const params = ontologyId ? { ontologyId } : {};
  const response = await api.get<DistributionItem[]>('/analytics/relationship-distribution', { params });
  return response.data;
};

export const getNodeDistribution = async (ontologyId?: string): Promise<DistributionItem[]> => {
  const params = ontologyId ? { ontologyId } : {};
  const response = await api.get<DistributionItem[]>('/analytics/node-distribution', { params });
  return response.data;
};

export const getConnectedNodes = async (nodeName: string, ontologyId?: string): Promise<ConnectionInfo[]> => {
  const params = ontologyId ? { ontologyId } : {};
  const response = await api.get<ConnectionInfo[]>(`/analytics/connected-to/${encodeURIComponent(nodeName)}`, { params });
  return response.data;
};

export const getAnalyticsSummary = async (ontologyId?: string): Promise<AnalyticsSummary> => {
  const params = ontologyId ? { ontologyId } : {};
  const response = await api.get<AnalyticsSummary>('/analytics/summary', { params });
  return response.data;
};

export const findPath = async (from: string, to: string): Promise<PathResult> => {
  const response = await api.get<PathResult>('/analytics/path', { params: { from, to } });
  return response.data;
};
