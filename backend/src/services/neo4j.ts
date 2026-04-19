import neo4j, { Driver, Session } from 'neo4j-driver';

const NEO4J_URI = process.env.NEO4J_URI || 'neo4j://localhost:7687';
const NEO4J_USER = process.env.NEO4J_USER || 'neo4j';
const NEO4J_PASSWORD = process.env.NEO4J_PASSWORD || 'password123';

let driver: Driver;

// Default word types
const defaultWordTypes = ['مكان', 'كائن', 'معنى', 'قيمة', 'مفهوم', 'حالة'];

// Default relationship types (Arabic)
const defaultRelationshipTypes = ['مرادف', 'ضد', 'جزء من', 'يسبب', 'مرتبط بـ', 'استعارة لـ', 'يمنح', 'يحتاج', 'شرط لـ', 'يحول'];

export const initNeo4j = async (): Promise<void> => {
  driver = neo4j.driver(NEO4J_URI, neo4j.auth.basic(NEO4J_USER, NEO4J_PASSWORD));
  
  try {
    await driver.verifyConnectivity();
    console.log('Connected to Neo4j');
    
    // Create indexes for better performance
    const session = driver.session();
    try {
      await session.run('CREATE INDEX word_name IF NOT EXISTS FOR (w:Word) ON (w.name)');
      await session.run('CREATE INDEX word_type IF NOT EXISTS FOR (w:Word) ON (w.type)');
      await session.run('CREATE INDEX word_type_name IF NOT EXISTS FOR (t:WordType) ON (t.name)');
      await session.run('CREATE INDEX rel_type_name IF NOT EXISTS FOR (t:RelationshipType) ON (t.name)');
      console.log('Indexes created successfully');
      
      // Seed default word types
      for (const typeName of defaultWordTypes) {
        await session.run(
          'MERGE (t:WordType {name: $name})',
          { name: typeName }
        );
      }
      console.log('Default word types seeded');
      
      // Seed default relationship types
      for (const typeName of defaultRelationshipTypes) {
        await session.run(
          'MERGE (t:RelationshipType {name: $name})',
          { name: typeName }
        );
      }
      console.log('Default relationship types seeded');
    } finally {
      await session.close();
    }
  } catch (error) {
    console.error('Failed to connect to Neo4j:', error);
    throw error;
  }
};

export const getSession = (): Session => {
  if (!driver) {
    throw new Error('Neo4j driver not initialized');
  }
  return driver.session();
};

export const closeNeo4j = async (): Promise<void> => {
  if (driver) {
    await driver.close();
  }
};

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

// Relationship type mapping
export const relationshipTypes: Record<string, string> = {
  'SYNONYM': 'مرادف',
  'ANTONYM': 'ضد',
  'PART_OF': 'جزء من',
  'CAUSES': 'يسبب',
  'RELATED_TO': 'مرتبط بـ',
  'METAPHOR': 'استعارة لـ',
  'GRANTS': 'يمنح',
  'NEEDS': 'يحتاج',
  'CONDITION_FOR': 'شرط لـ',
  'PREVENTS': 'يحول'
};

export const arabicToEnglishType: Record<string, string> = Object.entries(relationshipTypes)
  .reduce((acc, [eng, ar]) => ({ ...acc, [ar]: eng }), {});

