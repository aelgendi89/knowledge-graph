import { Router, Request, Response } from 'express';
import { getSession } from '../services/neo4j';

const router = Router();

export interface Ontology {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
}

// Get all ontologies
router.get('/', async (_req: Request, res: Response) => {
  const session = getSession();
  try {
    const result = await session.run('MATCH (o:Ontology) RETURN o ORDER BY o.createdAt DESC');
    const ontologies: Ontology[] = result.records.map(record => {
      const node = record.get('o');
      return {
        id: node.elementId,
        name: node.properties.name,
        description: node.properties.description || '',
        color: node.properties.color || '#D4AF37',
        createdAt: node.properties.createdAt || new Date().toISOString()
      };
    });
    res.json(ontologies);
  } catch (error) {
    console.error('Error fetching ontologies:', error);
    res.status(500).json({ error: 'Failed to fetch ontologies' });
  } finally {
    await session.close();
  }
});

// Get single ontology by ID
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const session = getSession();
  try {
    const result = await session.run(
      'MATCH (o:Ontology) WHERE elementId(o) = $id RETURN o',
      { id }
    );
    
    if (result.records.length === 0) {
      res.status(404).json({ error: 'Ontology not found' });
      return;
    }
    
    const node = result.records[0].get('o');
    res.json({
      id: node.elementId,
      name: node.properties.name,
      description: node.properties.description || '',
      color: node.properties.color || '#D4AF37',
      createdAt: node.properties.createdAt || new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching ontology:', error);
    res.status(500).json({ error: 'Failed to fetch ontology' });
  } finally {
    await session.close();
  }
});

// Create a new ontology
router.post('/', async (req: Request, res: Response) => {
  const { name, description, color } = req.body;
  
  if (!name) {
    res.status(400).json({ error: 'Name is required' });
    return;
  }

  const session = getSession();
  try {
    // Check if ontology already exists
    const existingResult = await session.run(
      'MATCH (o:Ontology {name: $name}) RETURN o',
      { name }
    );
    
    if (existingResult.records.length > 0) {
      res.status(409).json({ error: 'Ontology with this name already exists' });
      return;
    }

    const result = await session.run(
      `CREATE (o:Ontology {
        name: $name, 
        description: $description, 
        color: $color,
        createdAt: datetime()
      }) RETURN o`,
      { 
        name, 
        description: description || '', 
        color: color || '#D4AF37'
      }
    );
    
    const node = result.records[0].get('o');
    res.status(201).json({
      id: node.elementId,
      name: node.properties.name,
      description: node.properties.description || '',
      color: node.properties.color || '#D4AF37',
      createdAt: node.properties.createdAt || new Date().toISOString()
    });
  } catch (error) {
    console.error('Error creating ontology:', error);
    res.status(500).json({ error: 'Failed to create ontology' });
  } finally {
    await session.close();
  }
});

// Update an ontology
router.put('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, description, color } = req.body;
  
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (o:Ontology) WHERE elementId(o) = $id
       SET o.name = $name, o.description = $description, o.color = $color
       RETURN o`,
      { id, name, description: description || '', color: color || '#D4AF37' }
    );
    
    if (result.records.length === 0) {
      res.status(404).json({ error: 'Ontology not found' });
      return;
    }
    
    const node = result.records[0].get('o');
    res.json({
      id: node.elementId,
      name: node.properties.name,
      description: node.properties.description || '',
      color: node.properties.color || '#D4AF37',
      createdAt: node.properties.createdAt || new Date().toISOString()
    });
  } catch (error) {
    console.error('Error updating ontology:', error);
    res.status(500).json({ error: 'Failed to update ontology' });
  } finally {
    await session.close();
  }
});

// Delete an ontology and all its data
router.delete('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const session = getSession();
  try {
    // Delete all nodes belonging to this ontology
    await session.run(
      `MATCH (o:Ontology) WHERE elementId(o) = $id
       OPTIONAL MATCH (w:Word)-[:BELONGS_TO]->(o)
       DETACH DELETE w, o`,
      { id }
    );
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting ontology:', error);
    res.status(500).json({ error: 'Failed to delete ontology' });
  } finally {
    await session.close();
  }
});

// Get ontology statistics
router.get('/:id/stats', async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const session = getSession();
  try {
    const nodeCountResult = await session.run(
      `MATCH (w:Word)-[:BELONGS_TO]->(o:Ontology) WHERE elementId(o) = $id
       RETURN count(w) as nodeCount`,
      { id }
    );
    
    const relCountResult = await session.run(
      `MATCH (w1:Word)-[:BELONGS_TO]->(o:Ontology) WHERE elementId(o) = $id
       MATCH (w1)-[r:RELATES_TO]-(w2:Word)-[:BELONGS_TO]->(o)
       RETURN count(DISTINCT r) as relCount`,
      { id }
    );
    
    const nodeCount = nodeCountResult.records[0]?.get('nodeCount')?.toNumber() || 0;
    const relCount = relCountResult.records[0]?.get('relCount')?.toNumber() || 0;
    
    res.json({ nodeCount, relCount });
  } catch (error) {
    console.error('Error fetching ontology stats:', error);
    res.status(500).json({ error: 'Failed to fetch ontology statistics' });
  } finally {
    await session.close();
  }
});

export default router;

