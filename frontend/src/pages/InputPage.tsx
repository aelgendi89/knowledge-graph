import { useState, useEffect, useCallback } from 'react';
import NodeForm from '../components/NodeForm';
import RelationshipForm from '../components/RelationshipForm';
import ExcelUpload from '../components/ExcelUpload';
import { WordNode, Relationship } from '../types/graph';
import { getNodes, getRelationships, deleteNode, deleteRelationship } from '../services/api';
import { useOntology } from '../contexts/OntologyContext';

function InputPage() {
  const { selectedOntology } = useOntology();
  const [nodes, setNodes] = useState<WordNode[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'nodes' | 'relationships' | 'upload'>('nodes');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [nodesData, relsData] = await Promise.all([
        getNodes(selectedOntology?.id),
        getRelationships(selectedOntology?.id)
      ]);
      setNodes(nodesData);
      setRelationships(relsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedOntology?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleNodeCreated = (node: WordNode) => {
    setNodes(prev => [...prev, node]);
  };

  const handleRelationshipCreated = (relationship: Relationship) => {
    setRelationships(prev => [...prev, relationship]);
  };

  const handleDeleteNode = async (id: string) => {
    try {
      await deleteNode(id);
      setNodes(prev => prev.filter(n => n.id !== id));
      // Also remove relationships involving this node
      setRelationships(prev => prev.filter(r => r.fromId !== id && r.toId !== id));
    } catch (error) {
      console.error('Error deleting node:', error);
    }
  };

  const handleDeleteRelationship = async (id: string) => {
    try {
      await deleteRelationship(id);
      setRelationships(prev => prev.filter(r => r.id !== id));
    } catch (error) {
      console.error('Error deleting relationship:', error);
    }
  };

  const handleUploadComplete = () => {
    // Refresh data after upload
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="text-golden-400 text-xl font-arabic">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Page Title */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-golden-400 font-arabic mb-2">
          إدخال البيانات
        </h2>
        <p className="text-midnight-300 font-arabic">
          أضف كلمات جديدة وعلاقات بينها لبناء شبكة المعرفة
        </p>
        
        {/* Selected Ontology Indicator */}
        {selectedOntology && (
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full border" 
            style={{ 
              backgroundColor: `${selectedOntology.color}15`,
              borderColor: `${selectedOntology.color}40`
            }}
          >
            <div 
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: selectedOntology.color }}
            />
            <span className="font-arabic text-sm" style={{ color: selectedOntology.color }}>
              إضافة إلى: {selectedOntology.name}
            </span>
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="flex justify-center gap-4 mb-8 flex-wrap">
        <button
          onClick={() => setActiveTab('nodes')}
          className={`px-6 py-3 rounded-xl font-arabic text-lg transition-all duration-300 ${
            activeTab === 'nodes'
              ? 'bg-gradient-to-r from-golden-500 to-golden-600 text-midnight-900 shadow-lg shadow-golden-500/30'
              : 'bg-midnight-800/50 text-midnight-300 hover:bg-midnight-700/50 border border-midnight-600'
          }`}
        >
          الكلمات ({nodes.length})
        </button>
        <button
          onClick={() => setActiveTab('relationships')}
          className={`px-6 py-3 rounded-xl font-arabic text-lg transition-all duration-300 ${
            activeTab === 'relationships'
              ? 'bg-gradient-to-r from-golden-500 to-golden-600 text-midnight-900 shadow-lg shadow-golden-500/30'
              : 'bg-midnight-800/50 text-midnight-300 hover:bg-midnight-700/50 border border-midnight-600'
          }`}
        >
          العلاقات ({relationships.length})
        </button>
        <button
          onClick={() => setActiveTab('upload')}
          className={`px-6 py-3 rounded-xl font-arabic text-lg transition-all duration-300 flex items-center gap-2 ${
            activeTab === 'upload'
              ? 'bg-gradient-to-r from-golden-500 to-golden-600 text-midnight-900 shadow-lg shadow-golden-500/30'
              : 'bg-midnight-800/50 text-midnight-300 hover:bg-midnight-700/50 border border-midnight-600'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          رفع Excel
        </button>
      </div>

      {activeTab === 'upload' ? (
        <div className="max-w-2xl mx-auto">
          <div className="bg-midnight-800/40 backdrop-blur-sm rounded-2xl p-6 border border-midnight-600/50">
            <ExcelUpload onUploadComplete={handleUploadComplete} ontologyId={selectedOntology?.id} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Form Section */}
          <div className="bg-midnight-800/40 backdrop-blur-sm rounded-2xl p-6 border border-midnight-600/50">
            {activeTab === 'nodes' ? (
              <NodeForm onNodeCreated={handleNodeCreated} ontologyId={selectedOntology?.id} />
            ) : (
              <RelationshipForm
                nodes={nodes}
                onRelationshipCreated={handleRelationshipCreated}
              />
            )}
          </div>

          {/* List Section */}
          <div className="bg-midnight-800/40 backdrop-blur-sm rounded-2xl p-6 border border-midnight-600/50">
            {activeTab === 'nodes' ? (
              <div>
                <h3 className="text-xl font-bold text-golden-400 font-arabic mb-4">
                  الكلمات الموجودة
                </h3>
                {nodes.length === 0 ? (
                  <p className="text-midnight-400 font-arabic text-center py-8">
                    لا توجد كلمات بعد. أضف كلمة جديدة!
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[500px] overflow-y-auto">
                    {nodes.map(node => (
                      <div
                        key={node.id}
                        className="flex items-center justify-between p-4 bg-midnight-700/50 rounded-xl border border-midnight-600/30 hover:border-golden-500/30 transition-colors"
                      >
                        <div>
                          <span className="text-lg text-white font-arabic">{node.name}</span>
                          <span className="mr-3 px-2 py-1 text-xs rounded-full bg-emerald-500/20 text-emerald-400 font-arabic">
                            {node.type}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDeleteNode(node.id)}
                          className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                          title="حذف"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <h3 className="text-xl font-bold text-golden-400 font-arabic mb-4">
                  العلاقات الموجودة
                </h3>
                {relationships.length === 0 ? (
                  <p className="text-midnight-400 font-arabic text-center py-8">
                    لا توجد علاقات بعد. أضف علاقة جديدة!
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[500px] overflow-y-auto">
                    {relationships.map(rel => (
                      <div
                        key={rel.id}
                        className="p-4 bg-midnight-700/50 rounded-xl border border-midnight-600/30 hover:border-golden-500/30 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 font-arabic">
                            <span className="text-white">{rel.from}</span>
                            <span className="px-2 py-1 text-xs rounded-full bg-golden-500/20 text-golden-400">
                              {rel.arabicType}
                            </span>
                            <span className="text-white">{rel.to}</span>
                          </div>
                          <button
                            onClick={() => handleDeleteRelationship(rel.id)}
                            className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                            title="حذف"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                        {rel.explanation && (
                          <p className="text-midnight-400 text-sm font-arabic mt-2">
                            {rel.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default InputPage;
