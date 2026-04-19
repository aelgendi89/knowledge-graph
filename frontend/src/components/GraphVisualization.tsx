import { useEffect, useRef, useState } from 'react';
import cytoscape, { Core, ElementDefinition } from 'cytoscape';
import { GraphData } from '../types/graph';

interface GraphVisualizationProps {
  data: GraphData;
}

// Color mapping for node types
const nodeTypeColors: Record<string, string> = {
  'مكان': '#10b981', // emerald
  'كائن': '#3b82f6', // blue
  'معنى': '#8b5cf6', // violet
  'قيمة': '#f59e0b', // amber
  'مفهوم': '#ec4899', // pink
  'حالة': '#6366f1', // indigo
};

// Color mapping for relationship types
const relationshipColors: Record<string, string> = {
  'SYNONYM': '#34d399',
  'ANTONYM': '#ef4444',
  'PART_OF': '#60a5fa',
  'CAUSES': '#f97316',
  'RELATED_TO': '#a78bfa',
  'METAPHOR': '#f472b6',
  'GRANTS': '#22d3ee',
  'NEEDS': '#fbbf24',
  'CONDITION_FOR': '#4ade80',
  'PREVENTS': '#fb7185',
};

function GraphVisualization({ data }: GraphVisualizationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; content: string } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Convert data to Cytoscape format
    const elements: ElementDefinition[] = [
      // Nodes
      ...data.nodes.map(node => ({
        data: {
          id: node.id,
          label: node.name,
          type: node.type,
        },
      })),
      // Edges
      ...data.relationships.map(rel => ({
        data: {
          id: rel.id,
          source: rel.fromId,
          target: rel.toId,
          label: rel.arabicType,
          type: rel.type,
          explanation: rel.explanation,
        },
      })),
    ];

    // Initialize Cytoscape
    const cy = cytoscape({
      container: containerRef.current,
      elements,
      style: [
        // Node styles
        {
          selector: 'node',
          style: {
            'label': 'data(label)',
            'text-valign': 'center',
            'text-halign': 'center',
            'background-color': (ele) => nodeTypeColors[ele.data('type')] || '#627d98',
            'color': '#ffffff',
            'font-size': '14px',
            'font-family': 'Noto Kufi Arabic, Cairo, sans-serif',
            'text-outline-color': '#102a43',
            'text-outline-width': 2,
            'width': 80,
            'height': 80,
            'border-width': 3,
            'border-color': '#1a365d',
            'transition-property': 'background-color, border-color, width, height',
            'transition-duration': 200,
          } as cytoscape.Css.Node,
        },
        // Selected/Highlighted node
        {
          selector: 'node.highlighted',
          style: {
            'border-color': '#fbbf24',
            'border-width': 4,
            'width': 100,
            'height': 100,
            'z-index': 999,
          } as cytoscape.Css.Node,
        },
        // Connected nodes
        {
          selector: 'node.connected',
          style: {
            'border-color': '#fbbf24',
            'border-width': 2,
            'opacity': 1,
          } as cytoscape.Css.Node,
        },
        // Faded nodes
        {
          selector: 'node.faded',
          style: {
            'opacity': 0.3,
          } as cytoscape.Css.Node,
        },
        // Edge styles
        {
          selector: 'edge',
          style: {
            'label': 'data(label)',
            'curve-style': 'bezier',
            'target-arrow-shape': 'triangle',
            'line-color': (ele) => relationshipColors[ele.data('type')] || '#627d98',
            'target-arrow-color': (ele) => relationshipColors[ele.data('type')] || '#627d98',
            'width': 2,
            'font-size': '11px',
            'font-family': 'Noto Kufi Arabic, Cairo, sans-serif',
            'color': '#d9e2ec',
            'text-background-color': '#102a43',
            'text-background-opacity': 0.8,
            'text-background-padding': '4px',
            'text-rotation': 'autorotate',
            'transition-property': 'line-color, opacity, width',
            'transition-duration': 200,
          } as cytoscape.Css.Edge,
        },
        // Highlighted edge
        {
          selector: 'edge.highlighted',
          style: {
            'width': 4,
            'z-index': 999,
          } as cytoscape.Css.Edge,
        },
        // Faded edge
        {
          selector: 'edge.faded',
          style: {
            'opacity': 0.2,
          } as cytoscape.Css.Edge,
        },
      ],
      layout: {
        name: 'cose',
        idealEdgeLength: () => 150,
        nodeOverlap: 20,
        refresh: 20,
        fit: true,
        padding: 50,
        randomize: true,
        componentSpacing: 100,
        nodeRepulsion: () => 8000,
        edgeElasticity: () => 100,
        nestingFactor: 5,
        gravity: 80,
        numIter: 1000,
        initialTemp: 200,
        coolingFactor: 0.95,
        minTemp: 1.0,
      },
      minZoom: 0.2,
      maxZoom: 3,
      wheelSensitivity: 0.3,
    });

    cyRef.current = cy;

    // Event handlers
    cy.on('tap', 'node', (evt) => {
      const node = evt.target;
      const nodeId = node.id();

      // Clear previous highlights
      cy.elements().removeClass('highlighted connected faded');

      if (selectedNode === nodeId) {
        // Deselect
        setSelectedNode(null);
      } else {
        // Select and highlight
        setSelectedNode(nodeId);
        
        // Fade all elements first
        cy.elements().addClass('faded');
        
        // Highlight selected node
        node.removeClass('faded').addClass('highlighted');
        
        // Highlight connected edges and nodes
        const connectedEdges = node.connectedEdges();
        const connectedNodes = connectedEdges.connectedNodes();
        
        connectedEdges.removeClass('faded').addClass('highlighted');
        connectedNodes.removeClass('faded').addClass('connected');
      }
    });

    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        // Clicked on background - clear selection
        cy.elements().removeClass('highlighted connected faded');
        setSelectedNode(null);
      }
    });

    // Tooltip on edge hover
    cy.on('mouseover', 'edge', (evt) => {
      const edge = evt.target;
      const explanation = edge.data('explanation');
      if (explanation) {
        const renderedPos = evt.renderedPosition;
        setTooltip({
          x: renderedPos.x,
          y: renderedPos.y - 20,
          content: explanation,
        });
      }
    });

    cy.on('mouseout', 'edge', () => {
      setTooltip(null);
    });

    // Cleanup
    return () => {
      cy.destroy();
    };
  }, [data, selectedNode]);

  const handleZoomIn = () => {
    if (cyRef.current) {
      cyRef.current.zoom(cyRef.current.zoom() * 1.2);
    }
  };

  const handleZoomOut = () => {
    if (cyRef.current) {
      cyRef.current.zoom(cyRef.current.zoom() / 1.2);
    }
  };

  const handleFit = () => {
    if (cyRef.current) {
      cyRef.current.fit(undefined, 50);
    }
  };

  const handleResetLayout = () => {
    if (cyRef.current) {
      cyRef.current.elements().removeClass('highlighted connected faded');
      setSelectedNode(null);
      cyRef.current.layout({
        name: 'cose',
        idealEdgeLength: () => 150,
        nodeOverlap: 20,
        refresh: 20,
        fit: true,
        padding: 50,
        randomize: true,
        componentSpacing: 100,
        nodeRepulsion: () => 8000,
        edgeElasticity: () => 100,
        nestingFactor: 5,
        gravity: 80,
        numIter: 1000,
        initialTemp: 200,
        coolingFactor: 0.95,
        minTemp: 1.0,
      }).run();
    }
  };

  return (
    <div className="relative w-full h-full">
      {/* Graph Container */}
      <div
        ref={containerRef}
        className="w-full h-full graph-container rounded-lg"
      />

      {/* Tooltip */}
      {tooltip && (
        <div
          className="absolute z-50 px-3 py-2 bg-midnight-800 border border-golden-500/30 rounded-lg text-white font-arabic text-sm shadow-lg pointer-events-none animate-fadeIn"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: 'translate(-50%, -100%)',
          }}
        >
          {tooltip.content}
        </div>
      )}

      {/* Controls */}
      <div className="absolute bottom-4 left-4 flex flex-col gap-2">
        <button
          onClick={handleZoomIn}
          className="p-2 bg-midnight-800/80 hover:bg-midnight-700 border border-midnight-600 rounded-lg text-white transition-colors"
          title="تكبير"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        </button>
        <button
          onClick={handleZoomOut}
          className="p-2 bg-midnight-800/80 hover:bg-midnight-700 border border-midnight-600 rounded-lg text-white transition-colors"
          title="تصغير"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>
        <button
          onClick={handleFit}
          className="p-2 bg-midnight-800/80 hover:bg-midnight-700 border border-midnight-600 rounded-lg text-white transition-colors"
          title="ملاءمة"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
        </button>
        <button
          onClick={handleResetLayout}
          className="p-2 bg-midnight-800/80 hover:bg-midnight-700 border border-midnight-600 rounded-lg text-white transition-colors"
          title="إعادة ترتيب"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {/* Legend */}
      <div className="absolute top-4 left-4 bg-midnight-800/90 backdrop-blur-sm border border-midnight-600/50 rounded-xl p-4 max-w-xs">
        <h4 className="text-golden-400 font-arabic text-sm font-bold mb-3">دليل الألوان</h4>
        <div className="space-y-2">
          <p className="text-midnight-300 text-xs font-arabic mb-2">أنواع الكلمات:</p>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(nodeTypeColors).map(([type, color]) => (
              <div key={type} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="text-xs text-midnight-200 font-arabic">{type}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Selection Info */}
      {selectedNode && (
        <div className="absolute top-4 right-4 bg-midnight-800/90 backdrop-blur-sm border border-golden-500/30 rounded-xl p-4 max-w-xs animate-fadeIn">
          <p className="text-midnight-300 text-xs font-arabic mb-1">الكلمة المحددة:</p>
          <p className="text-golden-400 font-arabic font-bold">
            {data.nodes.find(n => n.id === selectedNode)?.name}
          </p>
          <p className="text-midnight-400 text-xs font-arabic mt-1">
            انقر على الخلفية لإلغاء التحديد
          </p>
        </div>
      )}
    </div>
  );
}

export default GraphVisualization;

