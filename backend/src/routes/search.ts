import { Router, Request, Response } from 'express';
import { getSession, GraphData, WordNode, Relationship } from '../services/neo4j';

const router = Router();

// Get full graph data (optionally filtered by ontology)
router.get('/graph', async (req: Request, res: Response) => {
  const ontologyId = req.query.ontologyId as string | undefined;
  const session = getSession();
  
  try {
    let nodesQuery: string;
    let relsQuery: string;
    let params: Record<string, string> = {};
    
    if (ontologyId) {
      nodesQuery = `
        MATCH (w:Word)-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
        RETURN w
      `;
      relsQuery = `
        MATCH (from:Word)-[r:RELATES_TO]->(to:Word)
        WHERE (from)-[:BELONGS_TO]->(:Ontology) AND (to)-[:BELONGS_TO]->(:Ontology)
        MATCH (from)-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
        RETURN from, r, to
      `;
      params = { ontologyId };
    } else {
      nodesQuery = 'MATCH (w:Word) RETURN w';
      relsQuery = `
        MATCH (from:Word)-[r:RELATES_TO]->(to:Word)
        RETURN from, r, to
      `;
    }
    
    // Get all nodes
    const nodesResult = await session.run(nodesQuery, params);
    const nodes: WordNode[] = nodesResult.records.map(record => {
      const node = record.get('w');
      return {
        id: node.elementId,
        name: node.properties.name,
        type: node.properties.type
      };
    });

    // Get all relationships
    const relsResult = await session.run(relsQuery, params);
    
    const relationships: Relationship[] = relsResult.records.map(record => {
      const from = record.get('from');
      const to = record.get('to');
      const rel = record.get('r');
      const relType = rel.properties.type || '';
      
      return {
        id: rel.elementId,
        from: from.properties.name,
        fromId: from.elementId,
        to: to.properties.name,
        toId: to.elementId,
        type: relType,
        arabicType: relType,
        explanation: rel.properties.explanation || ''
      };
    });

    const graphData: GraphData = { nodes, relationships };
    res.json(graphData);
  } catch (error) {
    console.error('Error fetching graph:', error);
    res.status(500).json({ error: 'Failed to fetch graph data' });
  } finally {
    await session.close();
  }
});

// Search nodes and relationships (optionally filtered by ontology)
router.get('/search', async (req: Request, res: Response) => {
  const query = req.query.q as string;
  const ontologyId = req.query.ontologyId as string | undefined;
  
  if (!query || query.trim().length === 0) {
    res.json({ nodes: [], relationships: [] });
    return;
  }

  const searchTerm = query.trim();
  const session = getSession();
  
  try {
    const nodesMap = new Map<string, WordNode>();
    const relationshipsMap = new Map<string, Relationship>();

    let searchQuery: string;
    let params: Record<string, string> = { searchTerm };
    
    if (ontologyId) {
      searchQuery = `
        MATCH (w:Word)-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
          AND (w.name CONTAINS $searchTerm OR w.type CONTAINS $searchTerm)
        OPTIONAL MATCH (w)-[r:RELATES_TO]-(connected:Word)-[:BELONGS_TO]->(o)
        RETURN DISTINCT w, r, connected
      `;
      params = { searchTerm, ontologyId };
    } else {
      searchQuery = `
        MATCH (w:Word)
        WHERE w.name CONTAINS $searchTerm OR w.type CONTAINS $searchTerm
        OPTIONAL MATCH (w)-[r:RELATES_TO]-(connected:Word)
        RETURN DISTINCT w, r, connected
      `;
    }
    
    // Search for matching nodes and their connected relationships
    const result = await session.run(searchQuery, params);

    result.records.forEach(record => {
      const node = record.get('w');
      const connected = record.get('connected');
      const rel = record.get('r');

      // Add main node
      nodesMap.set(node.elementId, {
        id: node.elementId,
        name: node.properties.name,
        type: node.properties.type
      });

      // Add connected node if exists
      if (connected) {
        nodesMap.set(connected.elementId, {
          id: connected.elementId,
          name: connected.properties.name,
          type: connected.properties.type
        });
      }

      // Add relationship if exists
      if (rel) {
        const startId = rel.startNodeElementId;
        const endId = rel.endNodeElementId;
        
        const fromNode = startId === node.elementId ? node : connected;
        const toNode = endId === node.elementId ? node : connected;
        const relType = rel.properties.type || '';
        
        relationshipsMap.set(rel.elementId, {
          id: rel.elementId,
          from: fromNode.properties.name,
          fromId: fromNode.elementId,
          to: toNode.properties.name,
          toId: toNode.elementId,
          type: relType,
          arabicType: relType,
          explanation: rel.properties.explanation || ''
        });
      }
    });

    // Also search by relationship type or explanation
    let relSearchQuery: string;
    
    if (ontologyId) {
      relSearchQuery = `
        MATCH (from:Word)-[r:RELATES_TO]->(to:Word)
        WHERE (from)-[:BELONGS_TO]->(:Ontology) AND (to)-[:BELONGS_TO]->(:Ontology)
        MATCH (from)-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
          AND (r.type CONTAINS $searchTerm OR r.explanation CONTAINS $searchTerm)
        RETURN from, r, to
      `;
    } else {
      relSearchQuery = `
        MATCH (from:Word)-[r:RELATES_TO]->(to:Word)
        WHERE r.type CONTAINS $searchTerm
          OR r.explanation CONTAINS $searchTerm
        RETURN from, r, to
      `;
    }
    
    const relSearchResult = await session.run(relSearchQuery, params);

    relSearchResult.records.forEach(record => {
      const from = record.get('from');
      const to = record.get('to');
      const rel = record.get('r');
      const relType = rel.properties.type || '';

      nodesMap.set(from.elementId, {
        id: from.elementId,
        name: from.properties.name,
        type: from.properties.type
      });

      nodesMap.set(to.elementId, {
        id: to.elementId,
        name: to.properties.name,
        type: to.properties.type
      });

      relationshipsMap.set(rel.elementId, {
        id: rel.elementId,
        from: from.properties.name,
        fromId: from.elementId,
        to: to.properties.name,
        toId: to.elementId,
        type: relType,
        arabicType: relType,
        explanation: rel.properties.explanation || ''
      });
    });

    const graphData: GraphData = {
      nodes: Array.from(nodesMap.values()),
      relationships: Array.from(relationshipsMap.values())
    };

    res.json(graphData);
  } catch (error) {
    console.error('Error searching:', error);
    res.status(500).json({ error: 'Search failed' });
  } finally {
    await session.close();
  }
});

export default router;
