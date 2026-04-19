export interface WordNode {
  id: string;
  name: string;
  type: string;
}

export interface Relationship {
  id: string;
  from: string;
  fromId: string;
  to: string;
  toId: string;
  type: string;
  arabicType: string;
  explanation: string;
}

export interface GraphData {
  nodes: WordNode[];
  relationships: Relationship[];
}

export interface RelationshipType {
  value: string;
  label: string;
}

export interface TypeItem {
  id: string;
  name: string;
}

export interface Ontology {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
}

export interface OntologyStats {
  nodeCount: number;
  relCount: number;
}

// Default node types (used as fallback)
export const defaultNodeTypes = [
  { value: 'مكان', label: 'مكان' },
  { value: 'كائن', label: 'كائن' },
  { value: 'معنى', label: 'معنى' },
  { value: 'قيمة', label: 'قيمة' },
  { value: 'مفهوم', label: 'مفهوم' },
  { value: 'حالة', label: 'حالة' },
];

