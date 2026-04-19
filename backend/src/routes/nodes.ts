import { Router, Request, Response } from 'express';
import { getSession, WordNode } from '../services/neo4j';

const router = Router();

// Get all word nodes (optionally filtered by ontology)
router.get('/', async (req: Request, res: Response) => {
  const ontologyId = req.query.ontologyId as string | undefined;
  const session = getSession();
  
  try {
    let query: string;
    let params: Record<string, string> = {};
    
    if (ontologyId) {
      query = `
        MATCH (w:Word)-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
        RETURN w ORDER BY w.name
      `;
      params = { ontologyId };
    } else {
      query = 'MATCH (w:Word) RETURN w ORDER BY w.name';
    }
    
    const result = await session.run(query, params);
    const nodes: WordNode[] = result.records.map(record => {
      const node = record.get('w');
      return {
        id: node.elementId,
        name: node.properties.name,
        type: node.properties.type
      };
    });
    res.json(nodes);
  } catch (error) {
    console.error('Error fetching nodes:', error);
    res.status(500).json({ error: 'Failed to fetch nodes' });
  } finally {
    await session.close();
  }
});

// Create a new word node
router.post('/', async (req: Request, res: Response) => {
  const { name, type, ontologyId } = req.body;
  
  if (!name || !type) {
    res.status(400).json({ error: 'Name and type are required' });
    return;
  }

  const session = getSession();
  try {
    // Check if node already exists (within same ontology if specified)
    let existingQuery: string;
    let existingParams: Record<string, string> = { name };
    
    if (ontologyId) {
      existingQuery = `
        MATCH (w:Word {name: $name})-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
        RETURN w
      `;
      existingParams = { name, ontologyId };
    } else {
      existingQuery = 'MATCH (w:Word {name: $name}) WHERE NOT (w)-[:BELONGS_TO]->(:Ontology) RETURN w';
    }
    
    const existingResult = await session.run(existingQuery, existingParams);
    
    if (existingResult.records.length > 0) {
      res.status(409).json({ error: 'Word already exists in this ontology' });
      return;
    }

    let createQuery: string;
    let createParams: Record<string, string> = { name, type };
    
    if (ontologyId) {
      createQuery = `
        MATCH (o:Ontology) WHERE elementId(o) = $ontologyId
        CREATE (w:Word {name: $name, type: $type})
        CREATE (w)-[:BELONGS_TO]->(o)
        RETURN w
      `;
      createParams = { name, type, ontologyId };
    } else {
      createQuery = 'CREATE (w:Word {name: $name, type: $type}) RETURN w';
    }
    
    const result = await session.run(createQuery, createParams);
    
    if (result.records.length === 0) {
      res.status(404).json({ error: 'Ontology not found' });
      return;
    }
    
    const node = result.records[0].get('w');
    res.status(201).json({
      id: node.elementId,
      name: node.properties.name,
      type: node.properties.type
    });
  } catch (error) {
    console.error('Error creating node:', error);
    res.status(500).json({ error: 'Failed to create node' });
  } finally {
    await session.close();
  }
});

// Delete a word node
router.delete('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const session = getSession();
  try {
    await session.run(
      'MATCH (w:Word) WHERE elementId(w) = $id DETACH DELETE w',
      { id }
    );
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting node:', error);
    res.status(500).json({ error: 'Failed to delete node' });
  } finally {
    await session.close();
  }
});

export default router;
