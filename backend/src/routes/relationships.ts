import { Router, Request, Response } from 'express';
import { getSession, Relationship } from '../services/neo4j';

const router = Router();

// Get all relationships (optionally filtered by ontology)
router.get('/', async (req: Request, res: Response) => {
  const ontologyId = req.query.ontologyId as string | undefined;
  const session = getSession();
  
  try {
    let query: string;
    let params: Record<string, string> = {};
    
    if (ontologyId) {
      query = `
        MATCH (from:Word)-[r:RELATES_TO]->(to:Word)
        WHERE (from)-[:BELONGS_TO]->(:Ontology) AND (to)-[:BELONGS_TO]->(:Ontology)
        MATCH (from)-[:BELONGS_TO]->(o:Ontology)
        WHERE elementId(o) = $ontologyId
        RETURN from, r, to
      `;
      params = { ontologyId };
    } else {
      query = `
        MATCH (from:Word)-[r:RELATES_TO]->(to:Word)
        RETURN from, r, to
      `;
    }
    
    const result = await session.run(query, params);
    
    const relationships: Relationship[] = result.records.map(record => {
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
    
    res.json(relationships);
  } catch (error) {
    console.error('Error fetching relationships:', error);
    res.status(500).json({ error: 'Failed to fetch relationships' });
  } finally {
    await session.close();
  }
});

// Create a new relationship
router.post('/', async (req: Request, res: Response) => {
  const { fromId, toId, type, explanation } = req.body;
  
  if (!fromId || !toId || !type) {
    res.status(400).json({ error: 'fromId, toId, and type are required' });
    return;
  }

  const session = getSession();
  try {
    // Verify that the relationship type exists
    const typeCheck = await session.run(
      'MATCH (t:RelationshipType {name: $type}) RETURN t',
      { type }
    );
    
    if (typeCheck.records.length === 0) {
      res.status(400).json({ error: 'Invalid relationship type' });
      return;
    }

    // Create relationship with type as a property
    const result = await session.run(`
      MATCH (from:Word), (to:Word)
      WHERE elementId(from) = $fromId AND elementId(to) = $toId
      CREATE (from)-[r:RELATES_TO {type: $type, explanation: $explanation}]->(to)
      RETURN from, r, to
    `, { 
      fromId, 
      toId, 
      type,
      explanation: explanation || '' 
    });
    
    if (result.records.length === 0) {
      res.status(404).json({ error: 'One or both nodes not found' });
      return;
    }

    const record = result.records[0];
    const from = record.get('from');
    const to = record.get('to');
    const r = record.get('r');
    
    res.status(201).json({
      id: r.elementId,
      from: from.properties.name,
      fromId: from.elementId,
      to: to.properties.name,
      toId: to.elementId,
      type: type,
      arabicType: type,
      explanation: r.properties.explanation || ''
    });
  } catch (error) {
    console.error('Error creating relationship:', error);
    res.status(500).json({ error: 'Failed to create relationship' });
  } finally {
    await session.close();
  }
});

// Delete a relationship
router.delete('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const session = getSession();
  try {
    await session.run(`
      MATCH ()-[r]->()
      WHERE elementId(r) = $id
      DELETE r
    `, { id });
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting relationship:', error);
    res.status(500).json({ error: 'Failed to delete relationship' });
  } finally {
    await session.close();
  }
});

// Get relationship types from database
router.get('/types', async (_req: Request, res: Response) => {
  const session = getSession();
  try {
    const result = await session.run('MATCH (t:RelationshipType) RETURN t ORDER BY t.name');
    const types = result.records.map(record => {
      const type = record.get('t');
      return {
        value: type.properties.name,
        label: type.properties.name
      };
    });
    res.json(types);
  } catch (error) {
    console.error('Error fetching relationship types:', error);
    res.status(500).json({ error: 'Failed to fetch relationship types' });
  } finally {
    await session.close();
  }
});

export default router;
