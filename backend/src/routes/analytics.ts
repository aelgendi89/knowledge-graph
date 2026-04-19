import { Router, Request, Response } from 'express';
import { getSession } from '../services/neo4j';
import neo4j from 'neo4j-driver';

const router = Router();

// Get most connected nodes (nodes with most relationships)
router.get('/most-connected', async (req: Request, res: Response) => {
  const ontologyId = req.query.ontologyId as string | undefined;
  const limit = neo4j.int(parseInt(req.query.limit as string) || 10);
  const session = getSession();
  
  try {
    let query: string;
    let params: Record<string, unknown> = { limit };
    
    if (ontologyId) {
      query = `
        MATCH (w:Word)-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
        OPTIONAL MATCH (w)-[r:RELATES_TO]-()
        WITH w, count(r) as relCount
        ORDER BY relCount DESC
        LIMIT $limit
        RETURN w.name as name, w.type as type, relCount
      `;
      params = { ontologyId, limit };
    } else {
      query = `
        MATCH (w:Word)
        OPTIONAL MATCH (w)-[r:RELATES_TO]-()
        WITH w, count(r) as relCount
        ORDER BY relCount DESC
        LIMIT $limit
        RETURN w.name as name, w.type as type, relCount
      `;
    }
    
    const result = await session.run(query, params);
    const nodes = result.records.map(record => ({
      name: record.get('name'),
      type: record.get('type'),
      relationshipCount: record.get('relCount').toNumber()
    }));
    
    res.json(nodes);
  } catch (error) {
    console.error('Error fetching most connected nodes:', error);
    res.status(500).json({ error: 'Failed to fetch most connected nodes' });
  } finally {
    await session.close();
  }
});

// Get orphan nodes (nodes without any relationships)
router.get('/orphan-nodes', async (req: Request, res: Response) => {
  const ontologyId = req.query.ontologyId as string | undefined;
  const session = getSession();
  
  try {
    let query: string;
    let params: Record<string, string> = {};
    
    if (ontologyId) {
      query = `
        MATCH (w:Word)-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
        AND NOT (w)-[:RELATES_TO]-()
        RETURN w.name as name, w.type as type
        ORDER BY w.name
      `;
      params = { ontologyId };
    } else {
      query = `
        MATCH (w:Word)
        WHERE NOT (w)-[:RELATES_TO]-()
        RETURN w.name as name, w.type as type
        ORDER BY w.name
      `;
    }
    
    const result = await session.run(query, params);
    const nodes = result.records.map(record => ({
      name: record.get('name'),
      type: record.get('type')
    }));
    
    res.json(nodes);
  } catch (error) {
    console.error('Error fetching orphan nodes:', error);
    res.status(500).json({ error: 'Failed to fetch orphan nodes' });
  } finally {
    await session.close();
  }
});

// Get relationship type distribution
router.get('/relationship-distribution', async (req: Request, res: Response) => {
  const ontologyId = req.query.ontologyId as string | undefined;
  const session = getSession();
  
  try {
    let query: string;
    let params: Record<string, string> = {};
    
    if (ontologyId) {
      query = `
        MATCH (from:Word)-[r:RELATES_TO]->(to:Word)
        WHERE (from)-[:BELONGS_TO]->(:Ontology)
        MATCH (from)-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
        RETURN r.type as type, count(r) as count
        ORDER BY count DESC
      `;
      params = { ontologyId };
    } else {
      query = `
        MATCH ()-[r:RELATES_TO]->()
        RETURN r.type as type, count(r) as count
        ORDER BY count DESC
      `;
    }
    
    const result = await session.run(query, params);
    const distribution = result.records.map(record => ({
      type: record.get('type'),
      count: record.get('count').toNumber()
    }));
    
    res.json(distribution);
  } catch (error) {
    console.error('Error fetching relationship distribution:', error);
    res.status(500).json({ error: 'Failed to fetch relationship distribution' });
  } finally {
    await session.close();
  }
});

// Get node type distribution
router.get('/node-distribution', async (req: Request, res: Response) => {
  const ontologyId = req.query.ontologyId as string | undefined;
  const session = getSession();
  
  try {
    let query: string;
    let params: Record<string, string> = {};
    
    if (ontologyId) {
      query = `
        MATCH (w:Word)-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
        RETURN w.type as type, count(w) as count
        ORDER BY count DESC
      `;
      params = { ontologyId };
    } else {
      query = `
        MATCH (w:Word)
        RETURN w.type as type, count(w) as count
        ORDER BY count DESC
      `;
    }
    
    const result = await session.run(query, params);
    const distribution = result.records.map(record => ({
      type: record.get('type'),
      count: record.get('count').toNumber()
    }));
    
    res.json(distribution);
  } catch (error) {
    console.error('Error fetching node distribution:', error);
    res.status(500).json({ error: 'Failed to fetch node distribution' });
  } finally {
    await session.close();
  }
});

// Get nodes connected to a specific node
router.get('/connected-to/:nodeName', async (req: Request, res: Response) => {
  const { nodeName } = req.params;
  const ontologyId = req.query.ontologyId as string | undefined;
  const session = getSession();
  
  try {
    let query: string;
    let params: Record<string, string> = { nodeName };
    
    if (ontologyId) {
      query = `
        MATCH (w:Word {name: $nodeName})-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
        MATCH (w)-[r:RELATES_TO]-(connected:Word)
        RETURN connected.name as name, connected.type as type, r.type as relationType,
               CASE WHEN startNode(r) = w THEN 'outgoing' ELSE 'incoming' END as direction
        ORDER BY connected.name
      `;
      params = { nodeName, ontologyId };
    } else {
      query = `
        MATCH (w:Word {name: $nodeName})-[r:RELATES_TO]-(connected:Word)
        RETURN connected.name as name, connected.type as type, r.type as relationType,
               CASE WHEN startNode(r) = w THEN 'outgoing' ELSE 'incoming' END as direction
        ORDER BY connected.name
      `;
    }
    
    const result = await session.run(query, params);
    const connections = result.records.map(record => ({
      name: record.get('name'),
      type: record.get('type'),
      relationType: record.get('relationType'),
      direction: record.get('direction')
    }));
    
    res.json(connections);
  } catch (error) {
    console.error('Error fetching connected nodes:', error);
    res.status(500).json({ error: 'Failed to fetch connected nodes' });
  } finally {
    await session.close();
  }
});

// Get summary statistics
router.get('/summary', async (req: Request, res: Response) => {
  const ontologyId = req.query.ontologyId as string | undefined;
  const session = getSession();
  
  try {
    let query: string;
    let params: Record<string, string> = {};
    
    // Use a single combined query to avoid transaction issues
    if (ontologyId) {
      query = `
        MATCH (w:Word)-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
        WITH collect(w) as words, count(w) as nodeCount
        UNWIND words as w
        OPTIONAL MATCH (w)-[r:RELATES_TO]-()
        WITH nodeCount, w, count(r) as relCount
        WITH nodeCount, collect({node: w, relCount: relCount}) as nodeRels
        UNWIND nodeRels as nr
        WITH nodeCount, sum(CASE WHEN nr.relCount > 0 THEN nr.relCount ELSE 0 END) / 2 as totalRels, 
             avg(nr.relCount) as avgRel, max(nr.relCount) as maxRel
        RETURN nodeCount as totalNodes, toInteger(totalRels) as totalRelationships, avgRel, maxRel
      `;
      params = { ontologyId };
    } else {
      query = `
        MATCH (w:Word)
        WITH collect(w) as words, count(w) as nodeCount
        UNWIND words as w
        OPTIONAL MATCH (w)-[r:RELATES_TO]-()
        WITH nodeCount, w, count(r) as relCount
        WITH nodeCount, collect({node: w, relCount: relCount}) as nodeRels
        UNWIND nodeRels as nr
        WITH nodeCount, sum(CASE WHEN nr.relCount > 0 THEN nr.relCount ELSE 0 END) / 2 as totalRels, 
             avg(nr.relCount) as avgRel, max(nr.relCount) as maxRel
        RETURN nodeCount as totalNodes, toInteger(totalRels) as totalRelationships, avgRel, maxRel
      `;
    }
    
    const result = await session.run(query, params);
    
    if (result.records.length === 0) {
      res.json({
        totalNodes: 0,
        totalRelationships: 0,
        averageRelationshipsPerNode: '0.00',
        maxRelationshipsOnNode: 0
      });
      return;
    }
    
    const record = result.records[0];
    const nodeCount = record.get('totalNodes')?.toNumber?.() || record.get('totalNodes') || 0;
    const relCount = record.get('totalRelationships')?.toNumber?.() || record.get('totalRelationships') || 0;
    const avgRel = record.get('avgRel') || 0;
    const maxRel = record.get('maxRel')?.toNumber?.() || record.get('maxRel') || 0;
    
    res.json({
      totalNodes: typeof nodeCount === 'number' ? nodeCount : parseInt(nodeCount),
      totalRelationships: typeof relCount === 'number' ? relCount : parseInt(relCount),
      averageRelationshipsPerNode: typeof avgRel === 'number' ? avgRel.toFixed(2) : parseFloat(avgRel).toFixed(2),
      maxRelationshipsOnNode: typeof maxRel === 'number' ? maxRel : parseInt(maxRel)
    });
  } catch (error) {
    console.error('Error fetching summary:', error);
    res.status(500).json({ error: 'Failed to fetch summary' });
  } finally {
    await session.close();
  }
});

// Find shortest path between two nodes
router.get('/path', async (req: Request, res: Response) => {
  const from = req.query.from as string;
  const to = req.query.to as string;
  const session = getSession();
  
  if (!from || !to) {
    res.status(400).json({ error: 'Both "from" and "to" parameters are required' });
    return;
  }
  
  try {
    const result = await session.run(`
      MATCH path = shortestPath((a:Word {name: $from})-[*]-(b:Word {name: $to}))
      RETURN [n IN nodes(path) | n.name] as nodes,
             [r IN relationships(path) | r.type] as relationships,
             length(path) as pathLength
    `, { from, to });
    
    if (result.records.length === 0) {
      res.json({ found: false, message: 'No path found between these nodes' });
      return;
    }
    
    const record = result.records[0];
    res.json({
      found: true,
      nodes: record.get('nodes'),
      relationships: record.get('relationships'),
      pathLength: record.get('pathLength').toNumber()
    });
  } catch (error) {
    console.error('Error finding path:', error);
    res.status(500).json({ error: 'Failed to find path' });
  } finally {
    await session.close();
  }
});

export default router;
