import { Router, Request, Response } from 'express';
import { getSession } from '../services/neo4j';

const router = Router();

// Get all word types
router.get('/word-types', async (_req: Request, res: Response) => {
  const session = getSession();
  try {
    const result = await session.run('MATCH (t:WordType) RETURN t ORDER BY t.name');
    const types = result.records.map(record => {
      const type = record.get('t');
      return {
        id: type.elementId,
        name: type.properties.name
      };
    });
    res.json(types);
  } catch (error) {
    console.error('Error fetching word types:', error);
    res.status(500).json({ error: 'Failed to fetch word types' });
  } finally {
    await session.close();
  }
});

// Create a new word type
router.post('/word-types', async (req: Request, res: Response) => {
  const { name } = req.body;
  
  if (!name || !name.trim()) {
    res.status(400).json({ error: 'Name is required' });
    return;
  }

  const session = getSession();
  try {
    // Check if type already exists
    const existing = await session.run(
      'MATCH (t:WordType {name: $name}) RETURN t',
      { name: name.trim() }
    );
    
    if (existing.records.length > 0) {
      res.status(409).json({ error: 'Type already exists' });
      return;
    }

    const result = await session.run(
      'CREATE (t:WordType {name: $name}) RETURN t',
      { name: name.trim() }
    );
    
    const type = result.records[0].get('t');
    res.status(201).json({
      id: type.elementId,
      name: type.properties.name
    });
  } catch (error) {
    console.error('Error creating word type:', error);
    res.status(500).json({ error: 'Failed to create word type' });
  } finally {
    await session.close();
  }
});

// Delete a word type
router.delete('/word-types/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const session = getSession();
  try {
    // Check if any words are using this type
    const typeResult = await session.run(
      'MATCH (t:WordType) WHERE elementId(t) = $id RETURN t.name as name',
      { id }
    );
    
    if (typeResult.records.length === 0) {
      res.status(404).json({ error: 'Type not found' });
      return;
    }
    
    const typeName = typeResult.records[0].get('name');
    
    const usageCheck = await session.run(
      'MATCH (w:Word {type: $typeName}) RETURN count(w) as count',
      { typeName }
    );
    
    const usageCount = usageCheck.records[0].get('count').toNumber();
    if (usageCount > 0) {
      res.status(400).json({ 
        error: `لا يمكن حذف هذا النوع لأنه مستخدم في ${usageCount} كلمة` 
      });
      return;
    }
    
    await session.run(
      'MATCH (t:WordType) WHERE elementId(t) = $id DELETE t',
      { id }
    );
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting word type:', error);
    res.status(500).json({ error: 'Failed to delete word type' });
  } finally {
    await session.close();
  }
});

// Get all relationship types
router.get('/relationship-types', async (_req: Request, res: Response) => {
  const session = getSession();
  try {
    const result = await session.run('MATCH (t:RelationshipType) RETURN t ORDER BY t.name');
    const types = result.records.map(record => {
      const type = record.get('t');
      return {
        id: type.elementId,
        name: type.properties.name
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

// Create a new relationship type
router.post('/relationship-types', async (req: Request, res: Response) => {
  const { name } = req.body;
  
  if (!name || !name.trim()) {
    res.status(400).json({ error: 'Name is required' });
    return;
  }

  const session = getSession();
  try {
    // Check if type already exists
    const existing = await session.run(
      'MATCH (t:RelationshipType {name: $name}) RETURN t',
      { name: name.trim() }
    );
    
    if (existing.records.length > 0) {
      res.status(409).json({ error: 'Type already exists' });
      return;
    }

    const result = await session.run(
      'CREATE (t:RelationshipType {name: $name}) RETURN t',
      { name: name.trim() }
    );
    
    const type = result.records[0].get('t');
    res.status(201).json({
      id: type.elementId,
      name: type.properties.name
    });
  } catch (error) {
    console.error('Error creating relationship type:', error);
    res.status(500).json({ error: 'Failed to create relationship type' });
  } finally {
    await session.close();
  }
});

// Delete a relationship type
router.delete('/relationship-types/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const session = getSession();
  try {
    // Check if any relationships are using this type
    const typeResult = await session.run(
      'MATCH (t:RelationshipType) WHERE elementId(t) = $id RETURN t.name as name',
      { id }
    );
    
    if (typeResult.records.length === 0) {
      res.status(404).json({ error: 'Type not found' });
      return;
    }
    
    const typeName = typeResult.records[0].get('name');
    
    const usageCheck = await session.run(
      'MATCH ()-[r:RELATES_TO {type: $typeName}]->() RETURN count(r) as count',
      { typeName }
    );
    
    const usageCount = usageCheck.records[0].get('count').toNumber();
    if (usageCount > 0) {
      res.status(400).json({ 
        error: `لا يمكن حذف هذا النوع لأنه مستخدم في ${usageCount} علاقة` 
      });
      return;
    }
    
    await session.run(
      'MATCH (t:RelationshipType) WHERE elementId(t) = $id DELETE t',
      { id }
    );
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting relationship type:', error);
    res.status(500).json({ error: 'Failed to delete relationship type' });
  } finally {
    await session.close();
  }
});

export default router;

