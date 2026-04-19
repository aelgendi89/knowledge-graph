import express from 'express';
import cors from 'cors';
import { initNeo4j, closeNeo4j } from './services/neo4j';
import nodesRouter from './routes/nodes';
import relationshipsRouter from './routes/relationships';
import searchRouter from './routes/search';
import typesRouter from './routes/types';
import uploadRouter from './routes/upload';
import ontologiesRouter from './routes/ontologies';
import analyticsRouter from './routes/analytics';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/nodes', nodesRouter);
app.use('/api/relationships', relationshipsRouter);
app.use('/api/types', typesRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/ontologies', ontologiesRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api', searchRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Arabic Knowledge Graph API' });
});

// Error handling middleware
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
const startServer = async () => {
  try {
    await initNeo4j();
    
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down...');
  await closeNeo4j();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down...');
  await closeNeo4j();
  process.exit(0);
});

startServer();

