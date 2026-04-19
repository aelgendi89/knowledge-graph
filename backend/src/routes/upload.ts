import { Router, Request, Response } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { getSession } from '../services/neo4j';

const router = Router();

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  fileFilter: (_req, file, cb) => {
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'application/octet-stream'
    ];
    if (allowedTypes.includes(file.mimetype) || file.originalname.endsWith('.xlsx') || file.originalname.endsWith('.xls')) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

interface ExcelRow {
  object1: string;
  relation: string;
  object2: string;
}

interface UploadResult {
  totalRows: number;
  nodesCreated: number;
  relationshipsCreated: number;
  relationshipTypesCreated: number;
  errors: string[];
}

// Upload Excel file and process data
router.post('/excel', upload.single('file'), async (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }

  const ontologyId = req.body.ontologyId as string | undefined;
  const session = getSession();
  const result: UploadResult = {
    totalRows: 0,
    nodesCreated: 0,
    relationshipsCreated: 0,
    relationshipTypesCreated: 0,
    errors: []
  };

  try {
    // Parse Excel file
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { header: 1 });

    // Skip header row if it exists
    const rows: ExcelRow[] = [];
    for (let i = 0; i < data.length; i++) {
      const row = data[i] as unknown[];
      if (!row || row.length < 3) continue;
      
      const object1 = String(row[0] || '').trim();
      const relation = String(row[1] || '').trim();
      const object2 = String(row[2] || '').trim();
      
      // Skip empty rows or header row
      if (!object1 || !relation || !object2) continue;
      if (object1.toLowerCase() === 'object' || object1.toLowerCase() === 'object1') continue;
      
      rows.push({ object1, relation, object2 });
    }

    result.totalRows = rows.length;

    // Process each row
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      
      try {
        // 1. Create or get object1 node
        let node1Query: string;
        let node1Params: Record<string, string> = { name: row.object1 };
        
        if (ontologyId) {
          node1Query = `
            MATCH (o:Ontology) WHERE elementId(o) = $ontologyId
            MERGE (w:Word {name: $name})-[:BELONGS_TO]->(o)
            ON CREATE SET w.type = 'كائن'
            RETURN w, CASE WHEN w.name = $name THEN true ELSE false END as created
          `;
          node1Params = { name: row.object1, ontologyId };
        } else {
          node1Query = `
            MERGE (w:Word {name: $name})
            ON CREATE SET w.type = 'كائن'
            RETURN w, CASE WHEN w.name = $name THEN true ELSE false END as created
          `;
        }
        
        const node1Result = await session.run(node1Query, node1Params);
        const node1Created = node1Result.records[0]?.get('created');
        if (node1Created) result.nodesCreated++;

        // 2. Create or get object2 node
        let node2Query: string;
        let node2Params: Record<string, string> = { name: row.object2 };
        
        if (ontologyId) {
          node2Query = `
            MATCH (o:Ontology) WHERE elementId(o) = $ontologyId
            MERGE (w:Word {name: $name})-[:BELONGS_TO]->(o)
            ON CREATE SET w.type = 'كائن'
            RETURN w, CASE WHEN w.name = $name THEN true ELSE false END as created
          `;
          node2Params = { name: row.object2, ontologyId };
        } else {
          node2Query = `
            MERGE (w:Word {name: $name})
            ON CREATE SET w.type = 'كائن'
            RETURN w, CASE WHEN w.name = $name THEN true ELSE false END as created
          `;
        }
        
        const node2Result = await session.run(node2Query, node2Params);
        const node2Created = node2Result.records[0]?.get('created');
        if (node2Created) result.nodesCreated++;

        // 3. Create or get relationship type
        const relTypeResult = await session.run(`
          MERGE (t:RelationshipType {name: $name})
          RETURN t, CASE WHEN t.name = $name THEN true ELSE false END as created
        `, { name: row.relation });
        
        const relTypeCreated = relTypeResult.records[0]?.get('created');
        if (relTypeCreated) result.relationshipTypesCreated++;

        // 4. Create relationship between nodes
        await session.run(`
          MATCH (from:Word {name: $fromName}), (to:Word {name: $toName})
          MERGE (from)-[r:RELATES_TO {type: $relType}]->(to)
          RETURN r
        `, { 
          fromName: row.object1, 
          toName: row.object2, 
          relType: row.relation 
        });
        
        result.relationshipsCreated++;

      } catch (rowError) {
        console.error(`Error processing row ${i + 1}:`, rowError);
        result.errors.push(`صف ${i + 1}: خطأ في المعالجة - ${row.object1} → ${row.relation} → ${row.object2}`);
      }
    }

    res.json({
      success: true,
      message: 'تم رفع الملف ومعالجته بنجاح',
      result
    });

  } catch (error) {
    console.error('Error processing Excel file:', error);
    res.status(500).json({ 
      error: 'فشل في معالجة ملف Excel',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  } finally {
    await session.close();
  }
});

export default router;
