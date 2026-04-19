# Arabic Knowledge Graph - شبكة المعرفة العربية

A web application for building and visualizing Arabic ontology knowledge graphs. Create word nodes, define relationships between them, and explore the knowledge network through an interactive graph visualization.

## Features

- **Multiple Ontologies**: Create and manage separate knowledge graphs (e.g., Power Ontology, Agriculture Ontology) each with its own data
- **Data Entry Page**: Add Arabic words with types (مكان، كائن، معنى، قيمة، مفهوم، حالة) and create relationships between them
- **Graph Visualization**: Interactive knowledge graph with Cytoscape.js
- **Search**: Find words and relationships by name or type
- **Table View**: Alternative view showing data in structured tables
- **Excel Import**: Bulk import data from Excel files
- **Predefined Queries**: Quick analytics including most connected nodes, orphan nodes, distribution charts, and shortest path finder
- **RTL Support**: Full right-to-left Arabic text support

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **Database**: Neo4j (Graph Database)
- **Graph Visualization**: Cytoscape.js

## Prerequisites

- Node.js 18+
- Neo4j Desktop or Neo4j Community Server
- npm or yarn

## Getting Started

### 1. Install and Start Neo4j Database

#### Option A: Neo4j Desktop (Recommended for Development)

1. Download Neo4j Desktop from https://neo4j.com/download/
2. Install and launch Neo4j Desktop
3. Create a new project and add a local DBMS
4. Set the password to `password123` (or update `.env` in backend with your password)
5. Start the database

#### Option B: Neo4j Community Server

1. Download Neo4j Community Server from https://neo4j.com/download-center/
2. Extract and run:
   ```bash
   # Windows
   bin\neo4j console
   
   # Linux/Mac
   ./bin/neo4j console
   ```
3. Open http://localhost:7474 and set the password to `password123`

Neo4j will be available at:
- HTTP: http://localhost:7474 (Neo4j Browser)
- Bolt: bolt://localhost:7687

Default credentials: `neo4j` / `password123`

### 2. Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Start the Application

**Backend** (from project root):
```bash
cd backend
npm run dev
```
Server runs on http://localhost:3001

**Frontend** (in another terminal):
```bash
cd frontend
npm run dev
```
Application runs on http://localhost:5173

## API Endpoints

### Ontologies

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/ontologies` | Get all ontologies |
| POST | `/api/ontologies` | Create a new ontology |
| GET | `/api/ontologies/:id` | Get single ontology |
| PUT | `/api/ontologies/:id` | Update an ontology |
| DELETE | `/api/ontologies/:id` | Delete ontology and all its data |
| GET | `/api/ontologies/:id/stats` | Get ontology statistics |

### Nodes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/nodes` | Get all word nodes |
| GET | `/api/nodes?ontologyId=...` | Get nodes for specific ontology |
| POST | `/api/nodes` | Create a new word node |
| DELETE | `/api/nodes/:id` | Delete a word node |

### Relationships

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/relationships` | Get all relationships |
| GET | `/api/relationships?ontologyId=...` | Get relationships for specific ontology |
| POST | `/api/relationships` | Create a relationship |
| DELETE | `/api/relationships/:id` | Delete a relationship |
| GET | `/api/relationships/types` | Get relationship types |

### Graph & Search

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/graph` | Get full graph data |
| GET | `/api/graph?ontologyId=...` | Get graph for specific ontology |
| GET | `/api/search?q=term` | Search nodes and relationships |
| GET | `/api/search?q=term&ontologyId=...` | Search within specific ontology |

### Upload

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload/excel` | Upload Excel file (supports ontologyId in form data) |

### Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/summary` | Get summary statistics (total nodes, relationships, averages) |
| GET | `/api/analytics/most-connected` | Get nodes with most relationships |
| GET | `/api/analytics/orphan-nodes` | Get nodes without any relationships |
| GET | `/api/analytics/relationship-distribution` | Get count of each relationship type |
| GET | `/api/analytics/node-distribution` | Get count of each node type |
| GET | `/api/analytics/connected-to/:nodeName` | Get all nodes connected to a specific node |
| GET | `/api/analytics/path?from=...&to=...` | Find shortest path between two nodes |

All analytics endpoints support `?ontologyId=...` query parameter to filter by ontology.

## Predefined Queries

The application includes a quick analytics panel accessible from the main graph view. Click the chart icon (📊) to open it.

### Available Queries

| Query | Arabic Name | Description |
|-------|-------------|-------------|
| Summary | ملخص الشبكة | Overall statistics: total nodes, relationships, averages |
| Most Connected | الكلمات الأكثر ارتباطاً | Top 10 nodes with the most relationships |
| Orphan Nodes | كلمات بدون علاقات | Nodes that have no relationships |
| Relationship Distribution | توزيع أنواع العلاقات | Bar chart showing count of each relationship type |
| Node Distribution | توزيع أنواع الكلمات | Bar chart showing count of each node type |
| Shortest Path | أقصر مسار | Find the shortest path between any two nodes |

## Ontology Management

The application supports multiple separate knowledge graphs (ontologies). Each ontology:

- Has its own name, description, and color
- Contains its own set of words and relationships
- Can be selected from the dropdown in the navigation bar
- Shows statistics (word count, relationship count)

### Creating an Ontology

1. Navigate to "الأنطولوجيات" (Ontologies) page
2. Click "أنطولوجيا جديدة" (New Ontology)
3. Enter name, description, and choose a color
4. Click "إنشاء" (Create)

### Switching Between Ontologies

Use the dropdown selector in the navigation bar to:
- View "جميع الأنطولوجيات" (All Ontologies) - shows all data
- Select a specific ontology to filter data

## Relationship Types

| English | Arabic |
|---------|--------|
| SYNONYM | مرادف |
| ANTONYM | ضد |
| PART_OF | جزء من |
| CAUSES | يسبب |
| RELATED_TO | مرتبط بـ |
| METAPHOR | استعارة لـ |
| GRANTS | يمنح |
| NEEDS | يحتاج |
| CONDITION_FOR | شرط لـ |
| PREVENTS | يحول |

## Node Types

- مكان (Place)
- كائن (Entity)
- معنى (Meaning)
- قيمة (Value)
- مفهوم (Concept)
- حالة (State)

## Project Structure

```
knowledge-graph/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── GraphVisualization.tsx
│   │   │   ├── SearchBar.tsx
│   │   │   ├── NodeForm.tsx
│   │   │   ├── RelationshipForm.tsx
│   │   │   ├── ResultsTable.tsx
│   │   │   ├── ExcelUpload.tsx
│   │   │   ├── OntologySelector.tsx
│   │   │   └── AnalyticsPanel.tsx
│   │   ├── contexts/
│   │   │   └── OntologyContext.tsx
│   │   ├── pages/
│   │   │   ├── InputPage.tsx
│   │   │   ├── MainPage.tsx
│   │   │   └── OntologiesPage.tsx
│   │   ├── services/
│   │   │   └── api.ts
│   │   ├── types/
│   │   │   └── graph.ts
│   │   └── App.tsx
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   │   ├── nodes.ts
│   │   │   ├── relationships.ts
│   │   │   ├── search.ts
│   │   │   ├── ontologies.ts
│   │   │   ├── analytics.ts
│   │   │   ├── types.ts
│   │   │   └── upload.ts
│   │   ├── services/
│   │   │   └── neo4j.ts
│   │   └── index.ts
│   └── package.json
└── README.md
```

## Sample Data

To add the sample data from the requirements:

**Word Nodes:**
| Word | Type |
|------|------|
| الوطن | مكان |
| الإنسان | كائن |
| الأمان | معنى |
| الحرية | قيمة |
| الحلم | مفهوم |
| القيد | حالة |

**Relationships:**
| From | Relationship | To | Explanation |
|------|-------------|-----|-------------|
| الوطن | يمنح | الأمان | الوطن مصدر الأمان |
| الإنسان | يحتاج | الأمان | حاجة إنسانية |
| الحرية | شرط لـ | الحلم | الحلم يتطلب حرية |
| القيد | ضد | الحرية | علاقة تضاد |
| القيد | يحول | الحلم | القيد يقتل الحلم |
| الحلم | مرتبط بـ | الإنسان | الحلم خاص بالإنسان |

## License

MIT
